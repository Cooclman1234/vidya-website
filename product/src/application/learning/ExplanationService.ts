import type { SharedExplanation } from "@/core/learning/learning";
import type { ConceptService } from "./ConceptService";
import type { LearningStore } from "./ports";
import type { TurnJudge } from "./ports";

/** One tutor turn, as the browser reports it after the answer (its text is verified first; see receipts). */
export interface AnsweredTurn {
  sessionId: string;
  threadId: string;
  sessionTitle: string;
  question: string;
  /** The answer's text, exactly as the tutor route sent it. */
  answer: string;
  modelId: string | null;
  /** The page the learner had open, if any. */
  page: { label: string; text: string } | null;
  /** True when the tutor went back to an earlier slide of the lesson. */
  wentBack: boolean;
  /** Shared explanations the tutor was given for this turn, in the order given. */
  offered: readonly string[];
  /** The messages the answer was saved as. */
  messageIds: readonly string[];
  /** The learner's message this turn answered, if they wrote one. */
  questionMessageId: string | null;
}

/**
 * Server only. Remembers what worked: each explaining tutor turn becomes an
 * explanation (in every chat and mode), and how it landed becomes outcomes.
 * Explanations that worked for their learner are shared, by the database,
 * and offered to the tutor when another learner is stuck on the same thing.
 */
export class ExplanationService {
  constructor(
    private readonly store: LearningStore,
    private readonly concepts: ConceptService,
    private readonly judge: TurnJudge,
  ) {}

  /**
   * Explanations that worked for other learners, for the tutor to adapt:
   * for the concepts the learner is on (a lesson step's), or else those of
   * the chat's latest explanation, which the learner is likely asking about.
   */
  async sharedFor(
    userId: string,
    p: { sessionId: string; threadId: string; conceptIds?: readonly string[] },
  ): Promise<SharedExplanation[]> {
    const recent = await this.store.latestExplanation(userId, p.sessionId, p.threadId);
    const conceptIds = p.conceptIds?.length ? p.conceptIds : (recent?.conceptIds ?? []);
    if (conceptIds.length === 0) return [];
    return this.store.findExplanations(userId, {
      conceptIds,
      situation: recent?.situation ?? null,
      language: recent?.language ?? null,
      limit: 3,
    });
  }

  /**
   * After a tutor's answer: says how the explanation before it landed (when
   * the learner's message shows it), and keeps the answer as an explanation
   * when it explained something. Resolves with that explanation's id.
   */
  async recordTurn(userId: string, turn: AnsweredTurn): Promise<{ explanationId: string | null }> {
    if (!(await this.store.ownsSession(userId, turn.sessionId))) throw new Error("Not this learner's session.");

    const [previous, offered, outline] = await Promise.all([
      this.store.latestExplanation(userId, turn.sessionId, turn.threadId),
      turn.offered.length ? this.store.sharedByIds(turn.offered) : Promise.resolve([]),
      this.concepts.outline(),
    ]);
    const ordered = turn.offered.flatMap((id) => offered.filter((e) => e.id === id));
    const judgement = await this.judge.judge({
      sessionTitle: turn.sessionTitle,
      question: turn.question,
      answer: turn.answer,
      page: turn.page,
      previous,
      wentBack: turn.wentBack,
      offered: ordered,
      outline,
    });

    let changed = false;
    if (judgement.previous && previous) {
      await this.store.addOutcome(userId, {
        explanationId: previous.id,
        outcome: judgement.previous.outcome,
        signal: judgement.previous.signal,
        messageId: turn.questionMessageId,
      });
      changed = true;
    }

    let explanationId: string | null = null;
    const draft = judgement.explanation;
    if (draft) {
      const [explains, assumes] = await Promise.all([
        this.concepts.placeAll(draft.explains),
        this.concepts.placeAll(draft.assumes),
      ]);
      const explained = [...new Set(explains.filter((id): id is string => Boolean(id)))];
      const assumed = [...new Set(assumes.filter((id): id is string => Boolean(id)))].filter((id) => !explained.includes(id));
      if (explained.length) {
        explanationId = await this.store.addExplanation(userId, {
          sessionId: turn.sessionId,
          body: turn.answer.trim(),
          draft,
          explains: explained,
          assumes: assumed,
          taughtIn: turn.page ? `${turn.sessionTitle} — ${turn.page.label}` : turn.sessionTitle,
          modelId: turn.modelId,
          basedOn: draft.basedOn ? (ordered[draft.basedOn - 1]?.id ?? null) : null,
        });
        await this.store.linkMessages(userId, turn.messageIds, explanationId);
        await this.concepts.link(explained.flatMap((fromId) => assumed.map((toId) => ({ fromId, toId }))));
      }
    }

    if (changed) await this.store.rebuildKnowledge(userId);
    return { explanationId };
  }

  /**
   * "Next step": the learner went on without asking more, which counts as
   * understood for the session's latest explanation, if nothing was said about it yet.
   */
  async nextStep(userId: string, sessionId: string): Promise<void> {
    const recent = await this.store.latestExplanation(userId, sessionId);
    if (!recent || recent.judged) return;
    await this.store.addOutcome(userId, { explanationId: recent.id, outcome: "understood", signal: "next-step" });
    await this.store.rebuildKnowledge(userId);
  }

  /** "That helped" or "Still unclear" on a part of an explanation. */
  async feedback(userId: string, messageId: string, helped: boolean): Promise<boolean> {
    const explanationId = await this.store.explanationOfMessage(userId, messageId);
    if (!explanationId) return false;
    await this.store.addOutcome(userId, {
      explanationId,
      outcome: helped ? "understood" : "not-understood",
      signal: "feedback",
      messageId,
    });
    await this.store.rebuildKnowledge(userId);
    return true;
  }
}
