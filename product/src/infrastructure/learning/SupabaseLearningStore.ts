import type { SupabaseClient } from "@vidya/auth";
import type { ConceptTree, LearningStore, RecentExplanation } from "@/application/learning/ports";
import type { ConceptPath, SharedExplanation } from "@/core/learning/learning";

/*
 * Server only, as the service role: row-level security doesn't apply, so
 * every query here names the learner (user_id) itself.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function check<T>(result: { data: T; error: { message: string } | null }, doing: string): T {
  if (result.error) throw new Error(`[learning] ${doing}: ${result.error.message}`);
  return result.data;
}

/** The shared concept tree (see place_concept_path and link_concepts in the migrations). */
export class SupabaseConceptTree implements ConceptTree {
  constructor(private readonly db: SupabaseClient) {}

  async place(path: ConceptPath): Promise<string> {
    const ids = check(await this.db.rpc("place_concept_path", { p_path: path }), "place a concept") as string[];
    return ids[ids.length - 1];
  }

  async link(pairs: readonly { fromId: string; toId: string }[], kind: "builds-on" | "related"): Promise<void> {
    const rows = pairs.map(({ fromId, toId }) =>
      // A related link has no direction and is stored once, the smaller id first.
      kind === "related" && toId < fromId ? { from_id: toId, to_id: fromId, kind } : { from_id: fromId, to_id: toId, kind },
    );
    check(
      await this.db.from("concept_links").upsert(rows, { onConflict: "from_id,to_id,kind", ignoreDuplicates: true }),
      "link concepts",
    );
  }

  async outline(limit: number): Promise<string[]> {
    const top = check(
      await this.db.from("concepts").select("id, name").is("parent_id", null).order("name").limit(limit),
      "read the concept tree",
    ) as { id: string; name: string }[];
    if (top.length === 0) return [];
    const below = check(
      await this.db
        .from("concepts")
        .select("parent_id, name")
        .in("parent_id", top.map((t) => t.id))
        .order("name")
        .limit(limit),
      "read the concept tree",
    ) as { parent_id: string; name: string }[];
    return top.flatMap((t) => {
      const children = below.filter((b) => b.parent_id === t.id);
      return children.length ? children.map((c) => `${t.name} › ${c.name}`) : [t.name];
    });
  }
}

export class SupabaseLearningStore implements LearningStore {
  constructor(private readonly db: SupabaseClient) {}

  async ownsSession(userId: string, sessionId: string): Promise<boolean> {
    const rows = check(
      await this.db.from("sessions").select("id").eq("id", sessionId).eq("user_id", userId).limit(1),
      "find the session",
    );
    return (rows ?? []).length > 0;
  }

  async latestExplanation(userId: string, sessionId: string, threadId?: string): Promise<RecentExplanation | null> {
    // The chat's latest explaining message gives the explanation (explanations don't know their chat).
    let query = this.db
      .from("messages")
      .select("explanation_id")
      .eq("user_id", userId)
      .eq("session_id", sessionId)
      .not("explanation_id", "is", null)
      .order("created_at", { ascending: false })
      .limit(1);
    if (threadId) query = query.eq("thread_id", threadId);
    const [found] = check(await query, "find the latest explanation") as { explanation_id: string }[];
    if (!found) return null;

    const [row] = check(
      await this.db
        .from("explanations")
        .select("id, situation, language, body, explanation_concepts(concept_id, role, concepts(name))")
        .eq("id", found.explanation_id)
        .limit(1),
      "read the explanation",
    ) as unknown as {
      id: string;
      situation: string;
      language: string;
      body: string;
      explanation_concepts: { concept_id: string; role: string; concepts: { name: string } | { name: string }[] | null }[];
    }[];
    if (!row) return null;
    const outcomes = check(
      await this.db
        .from("explanation_outcomes")
        .select("id")
        .eq("explanation_id", row.id)
        .eq("user_id", userId)
        .limit(1),
      "read outcomes",
    );
    const explains = row.explanation_concepts.filter((c) => c.role === "explains");
    return {
      id: row.id,
      situation: row.situation,
      language: row.language,
      body: row.body,
      conceptIds: explains.map((c) => c.concept_id),
      concepts: explains.map((c) => [c.concepts ?? []].flat()[0]?.name ?? "").filter(Boolean),
      judged: (outcomes ?? []).length > 0,
    };
  }

  async explanationOfMessage(userId: string, messageId: string): Promise<string | null> {
    const [row] = check(
      await this.db.from("messages").select("explanation_id").eq("id", messageId).eq("user_id", userId).limit(1),
      "find the message",
    ) as { explanation_id: string | null }[];
    return row?.explanation_id ?? null;
  }

  async sharedByIds(ids: readonly string[]): Promise<SharedExplanation[]> {
    const valid = ids.filter((id) => UUID.test(id));
    if (valid.length === 0) return [];
    const rows = check(
      await this.db
        .from("explanations")
        .select("id, situation, material, taught_in, style, language, body")
        .in("id", valid)
        .eq("shared", true),
      "read shared explanations",
    ) as { id: string; situation: string; material: string | null; taught_in: string | null; style: string | null; language: string; body: string }[];
    return rows.map((r) => ({ ...r, taughtIn: r.taught_in, worked: 0, tried: 0 }));
  }

  async addExplanation(
    userId: string,
    e: Parameters<LearningStore["addExplanation"]>[1],
  ): Promise<string> {
    const [row] = check(
      await this.db
        .from("explanations")
        .insert({
          user_id: userId,
          session_id: e.sessionId,
          based_on: e.basedOn,
          situation: e.draft.situation,
          material: e.draft.material || null,
          taught_in: e.taughtIn,
          style: e.draft.style,
          language: e.draft.language,
          body: e.body,
          model_id: e.modelId,
        })
        .select("id"),
      "keep the explanation",
    ) as { id: string }[];
    const concepts = [
      ...e.explains.map((conceptId) => ({ explanation_id: row.id, concept_id: conceptId, role: "explains", user_id: userId })),
      ...e.assumes.map((conceptId) => ({ explanation_id: row.id, concept_id: conceptId, role: "assumes", user_id: userId })),
    ];
    if (concepts.length) check(await this.db.from("explanation_concepts").insert(concepts), "link the explanation");
    return row.id;
  }

  async linkMessages(userId: string, messageIds: readonly string[], explanationId: string): Promise<void> {
    if (messageIds.length === 0) return;
    check(
      await this.db
        .from("messages")
        .update({ explanation_id: explanationId })
        .in("id", [...messageIds])
        .eq("user_id", userId)
        .eq("role", "tutor"),
      "link the messages",
    );
  }

  async addOutcome(userId: string, o: Parameters<LearningStore["addOutcome"]>[1]): Promise<void> {
    check(
      await this.db.from("explanation_outcomes").insert({
        explanation_id: o.explanationId,
        user_id: userId,
        outcome: o.outcome,
        signal: o.signal,
        message_id: o.messageId ?? null,
      }),
      "keep the outcome",
    );
  }

  async addCharacteristics(userId: string, rows: Parameters<LearningStore["addCharacteristics"]>[1]): Promise<void> {
    // Concept ids come from the lesson plan, which the browser stores: keep only real ones.
    const asked = [...new Set(rows.map((r) => r.conceptId).filter((id): id is string => Boolean(id && UUID.test(id))))];
    const known = asked.length
      ? new Set(
          (check(await this.db.from("concepts").select("id").in("id", asked), "check concepts") as { id: string }[]).map(
            (c) => c.id,
          ),
        )
      : new Set<string>();
    check(
      await this.db.from("characteristics").insert(
        rows.map((r) => ({
          user_id: userId,
          kind: r.kind,
          concept_id: r.conceptId && known.has(r.conceptId) ? r.conceptId : null,
          statement: r.statement,
          confidence: r.confidence,
          origin: r.origin,
          session_id: r.sessionId,
          message_id: r.messageId ?? null,
        })),
      ),
      "keep what was learnt",
    );
  }

  async rebuildKnowledge(userId: string): Promise<void> {
    check(await this.db.rpc("rebuild_learner_concepts", { p_user: userId }), "update the knowledge graph");
  }

  async findExplanations(
    userId: string,
    q: Parameters<LearningStore["findExplanations"]>[1],
  ): Promise<SharedExplanation[]> {
    const conceptIds = q.conceptIds.filter((id) => UUID.test(id));
    if (conceptIds.length === 0) return [];
    const rows = check(
      await this.db.rpc("find_explanations", {
        p_user: userId,
        p_concepts: conceptIds,
        p_situation: q.situation,
        p_language: q.language,
        p_limit: q.limit,
      }),
      "find shared explanations",
    ) as {
      id: string;
      situation: string;
      material: string | null;
      taught_in: string | null;
      style: string | null;
      language: string;
      body: string;
      worked: number;
      tried: number;
    }[];
    return rows.map((r) => ({ ...r, taughtIn: r.taught_in }));
  }
}
