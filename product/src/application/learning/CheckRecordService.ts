import type { CheckVerdict } from "@/core/learning/learning";
import type { LearningStore } from "./ports";

/** How sure a judged prerequisite answer makes us of where the learner stands. */
const CHECK_CONFIDENCE = 0.8;

/**
 * Server only. What the prerequisite check shows about a learner: one
 * characteristic per judged answer (origin "check", its verdict as the kind,
 * the tutor's note as the statement). They outlive the session, and the
 * learner's knowledge graph is worked out again from them.
 */
export class CheckRecordService {
  constructor(private readonly store: LearningStore) {}

  async record(
    userId: string,
    p: {
      sessionId: string;
      items: readonly { concept: string; conceptId: string | null; verdict: CheckVerdict; note: string }[];
    },
  ): Promise<void> {
    if (p.items.length === 0) return;
    if (!(await this.store.ownsSession(userId, p.sessionId))) throw new Error("Not this learner's session.");
    await this.store.addCharacteristics(
      userId,
      p.items.map((item) => ({
        kind: item.verdict,
        conceptId: item.conceptId,
        statement: item.note ? `${item.concept}: ${item.note}` : item.concept,
        confidence: CHECK_CONFIDENCE,
        origin: "check",
        sessionId: p.sessionId,
      })),
    );
    await this.store.rebuildKnowledge(userId);
  }
}
