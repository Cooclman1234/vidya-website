import type {
  ChatMessageRepository,
  FolderRepository,
  LessonPlanRepository,
  SourceRepository,
  StudySessionRepository,
} from "@/application/ports";
import type { ChatMessage, ChatMessageSnapshot } from "@/core/chat/ChatMessage";
import type { Folder, FolderSnapshot } from "@/core/folder/Folder";
import type { LessonPlan, LessonPlanSnapshot } from "@/core/lesson/LessonPlan";
import type { Id } from "@/core/shared/types";
import type { Source } from "@/core/source/Source";
import type { SourceSnapshot } from "@/core/source/sourceTypes";
import type { SessionPlace, StudySession, StudySessionSnapshot } from "@/core/study/StudySession";
import { SupabaseRepository, type Row, type RowShape } from "./SupabaseRepository";

/*
 * One repository per table (see supabase/migrations): how its snapshots map
 * to columns, and the named queries the services ask for.
 */

const str = (value: unknown) => String(value ?? "");
const orNull = <V>(value: V | undefined) => (value === undefined ? null : value);

// --- folders ------------------------------------------------------------------

export const folderShape: RowShape<FolderSnapshot> = {
  toRow: (s) => ({
    id: s.id,
    name: s.name,
    description: s.description,
    kind: s.kind,
    created_at: s.createdAt,
    updated_at: s.updatedAt,
  }),
  toSnapshot: (r) => ({
    id: str(r.id),
    name: str(r.name),
    description: str(r.description),
    kind: str(r.kind),
    createdAt: str(r.created_at),
    updatedAt: str(r.updated_at),
  }),
};

export class SupabaseFolderRepository
  extends SupabaseRepository<Folder, FolderSnapshot>
  implements FolderRepository {}

// --- sources ------------------------------------------------------------------

/** The type-specific fields (SourceSnapshot.data) each have a column of their own. */
const SOURCE_COLUMNS = { fileName: "file_name", mimeType: "mime_type", size: "size_bytes", url: "url", body: "body" } as const;

export const sourceShape: RowShape<SourceSnapshot> = {
  toRow: (s) => ({
    id: s.id,
    folder_id: s.folderId,
    type: s.type,
    title: s.title,
    added_at: s.addedAt,
    ...Object.fromEntries(Object.entries(SOURCE_COLUMNS).map(([field, column]) => [column, orNull(s.data[field])])),
  }),
  toSnapshot: (r) => ({
    id: str(r.id),
    folderId: str(r.folder_id),
    type: str(r.type),
    title: str(r.title),
    addedAt: str(r.added_at),
    data: Object.fromEntries(
      Object.entries(SOURCE_COLUMNS).flatMap(([field, column]) =>
        r[column] === null || r[column] === undefined ? [] : [[field, r[column]]],
      ),
    ),
  }),
};

/** PostgREST takes ids in the URL; a long list goes in several requests. */
const IDS_PER_REQUEST = 100;

export class SupabaseSourceRepository
  extends SupabaseRepository<Source, SourceSnapshot>
  implements SourceRepository
{
  async inFolder(folderId: Id): Promise<Source[]> {
    const rows = await this.run(
      this.query().eq("folder_id", folderId).order("added_at", { ascending: false }),
      "load the sources",
    );
    return this.decodeAll(rows);
  }

  countInFolder(folderId: Id): Promise<number> {
    return this.count("folder_id", folderId);
  }

  async many(ids: readonly Id[]): Promise<Source[]> {
    const unique = [...new Set(ids)];
    const batches: Id[][] = [];
    for (let i = 0; i < unique.length; i += IDS_PER_REQUEST) batches.push(unique.slice(i, i + IDS_PER_REQUEST));
    const rows = await Promise.all(batches.map((batch) => this.run(this.query().in("id", batch), "load the sources")));
    return this.decodeAll(rows.flat());
  }
}

// --- sessions -----------------------------------------------------------------

/** A session's sources are rows of session_sources, in order. */
export const sessionShape: RowShape<StudySessionSnapshot> = {
  toRow: (s) => ({
    id: s.id,
    folder_id: s.folderId,
    title: s.title,
    kind: s.kind,
    mode: s.mode,
    created_at: s.createdAt,
  }),
  toSnapshot: (r) => ({
    id: str(r.id),
    folderId: str(r.folder_id),
    title: str(r.title),
    kind: str(r.kind),
    mode: str(r.mode),
    sourceIds: ((r.session_sources as { source_id: string; position: number }[] | undefined) ?? [])
      .slice()
      .sort((a, b) => a.position - b.position)
      .map((link) => link.source_id),
    createdAt: str(r.created_at),
    place: placeFrom(r.place),
  }),
};

/** `place` is written only by keepPlace (not by toRow), so saving a session leaves it as it is. */
function placeFrom(value: unknown): SessionPlace | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const pages: Record<Id, number> = {};
  if (v.pages && typeof v.pages === "object") {
    for (const [id, page] of Object.entries(v.pages)) {
      if (Number.isInteger(page) && (page as number) >= 0) pages[id] = page as number;
    }
  }
  return {
    sourceId: typeof v.sourceId === "string" ? v.sourceId : null,
    pages,
    threadId: typeof v.threadId === "string" ? v.threadId : null,
  };
}

export class SupabaseStudySessionRepository
  extends SupabaseRepository<StudySession, StudySessionSnapshot>
  implements StudySessionRepository
{
  async inFolder(folderId: Id): Promise<StudySession[]> {
    const rows = await this.run(
      this.query().eq("folder_id", folderId).order("created_at", { ascending: false }),
      "load the sessions",
    );
    return this.decodeAll(rows);
  }

  countInFolder(folderId: Id): Promise<number> {
    return this.count("folder_id", folderId);
  }

  async keepPlace(id: Id, place: SessionPlace): Promise<void> {
    await this.run(this.db.from("sessions").update({ place }).eq("id", id), "remember where you were");
  }

  /** The sessions, then which sources each has, in order. */
  override async saveMany(items: readonly StudySession[]): Promise<void> {
    if (items.length === 0) return;
    const snapshots = items.map((item) => this.codec.encode(item));
    await this.run(
      this.db.from("sessions").upsert(snapshots.map((s) => this.spec.shape.toRow(s))),
      "save the session",
    );
    for (const s of snapshots) {
      const links = s.sourceIds.map((sourceId, position) => ({ session_id: s.id, source_id: sourceId, position }));
      if (links.length) {
        await this.run(
          this.db.from("session_sources").upsert(links, { onConflict: "session_id,source_id" }),
          "save the session",
        );
      }
      let stale = this.db.from("session_sources").delete().eq("session_id", s.id);
      if (s.sourceIds.length) stale = stale.not("source_id", "in", `(${s.sourceIds.map((id) => `"${id}"`).join(",")})`);
      await this.run(stale, "save the session");
    }
    this.feed.publish(this.spec.topic);
  }
}

// --- messages -----------------------------------------------------------------

/**
 * `explanation_id` is the server's to set (see LearningService), so it is
 * read but never written from here: saving a message again can't undo it.
 */
export const messageShape: RowShape<ChatMessageSnapshot> = {
  toRow: (s) => ({
    id: s.id,
    session_id: s.sessionId,
    thread_id: s.threadId,
    role: s.role,
    body: s.body,
    context_source_ids: s.contextSourceIds,
    focus: s.focus ?? null,
    attached: s.attached ?? [],
    model_id: s.modelId ?? null,
    step: s.step ?? null,
    held: s.held ?? false,
    created_at: s.createdAt,
  }),
  toSnapshot: (r) => ({
    id: str(r.id),
    sessionId: str(r.session_id),
    threadId: str(r.thread_id),
    role: r.role === "learner" ? "learner" : "tutor",
    body: str(r.body),
    contextSourceIds: (r.context_source_ids as string[] | null) ?? [],
    createdAt: str(r.created_at),
    focus: (r.focus as ChatMessageSnapshot["focus"]) ?? null,
    modelId: (r.model_id as string | null) ?? null,
    attached: (r.attached as ChatMessageSnapshot["attached"]) ?? [],
    step: (r.step as number | null) ?? null,
    held: Boolean(r.held),
    explanationId: (r.explanation_id as string | null) ?? null,
  }),
};

export class SupabaseChatMessageRepository
  extends SupabaseRepository<ChatMessage, ChatMessageSnapshot>
  implements ChatMessageRepository
{
  async inThread(sessionId: Id, threadId: string): Promise<ChatMessage[]> {
    const rows = await this.run(
      this.query()
        .eq("session_id", sessionId)
        .eq("thread_id", threadId)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true }),
      "load the chat",
    );
    return this.decodeAll(rows);
  }
}

// --- lesson plans -------------------------------------------------------------

export const planShape: RowShape<LessonPlanSnapshot> = {
  toRow: (s) => ({
    session_id: s.id,
    destination: s.destination,
    assumes: s.assumes,
    order_note: s.orderNote,
    story: s.story,
    steps: s.steps,
    skipped: s.skipped,
    builds: s.builds ?? [],
    prerequisites: s.prerequisites ?? [],
    prerequisite_check: s.check ?? { answers: [], results: null, done: true },
    position: s.position,
    model_id: s.modelId,
    created_at: s.createdAt,
  }),
  toSnapshot: (r) => ({
    id: str(r.session_id),
    destination: str(r.destination),
    assumes: str(r.assumes),
    orderNote: str(r.order_note),
    story: str(r.story),
    steps: (r.steps as LessonPlanSnapshot["steps"]) ?? [],
    skipped: (r.skipped as LessonPlanSnapshot["skipped"]) ?? [],
    builds: (r.builds as LessonPlanSnapshot["builds"]) ?? [],
    prerequisites: (r.prerequisites as LessonPlanSnapshot["prerequisites"]) ?? [],
    check: (r.prerequisite_check as LessonPlanSnapshot["check"]) ?? undefined,
    position: Number(r.position ?? -1),
    modelId: (r.model_id as string | null) ?? null,
    createdAt: str(r.created_at),
  }),
};

/**
 * A plan, and the concepts each of its steps teaches (lesson_step_concepts),
 * written once per plan: they don't change as the lesson moves along.
 */
export class SupabaseLessonPlanRepository
  extends SupabaseRepository<LessonPlan, LessonPlanSnapshot>
  implements LessonPlanRepository
{
  /** Plans (by id and creation time) whose step concepts are already stored. */
  private readonly linked = new Set<string>();

  override async saveMany(items: readonly LessonPlan[]): Promise<void> {
    await super.saveMany(items);
    for (const plan of items) {
      const mark = `${plan.id}@${plan.createdAt.getTime()}`;
      if (this.linked.has(mark)) continue;
      const links: Row[] = plan.steps.flatMap((step, index) =>
        [...new Set(step.conceptIds ?? [])].map((conceptId) => ({ session_id: plan.id, step: index, concept_id: conceptId })),
      );
      if (links.length) {
        await this.run(
          this.db
            .from("lesson_step_concepts")
            .upsert(links, { onConflict: "session_id,step,concept_id", ignoreDuplicates: true }),
          "save the lesson plan",
        );
      }
      this.linked.add(mark);
    }
  }
}
