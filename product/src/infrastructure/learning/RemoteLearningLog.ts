import type { ChangeFeed, LearningLog } from "@/application/ports";
import {
  LEARNING_OUTCOME_ENDPOINT,
  LEARNING_TURN_ENDPOINT,
  type LearningOutcomePayload,
  type LearningTurnPayload,
} from "../tutor/wire";

/**
 * The browser's side of learner data: reports turns and outcomes to the
 * server's /api/learning routes, which keep them (as the service role).
 */
export class RemoteLearningLog implements LearningLog {
  constructor(private readonly feed: ChangeFeed) {}

  async answered(turn: Parameters<LearningLog["answered"]>[0]): Promise<void> {
    const payload: LearningTurnPayload = {
      sessionId: turn.session.id,
      threadId: turn.threadId,
      sessionTitle: turn.session.title,
      question: turn.question,
      said: turn.receipt.said,
      modelId: turn.receipt.modelId,
      offered: [...turn.receipt.offered],
      issuedAt: turn.receipt.issuedAt,
      receipt: turn.receipt.receipt,
      messageIds: [...turn.messageIds],
      questionMessageId: turn.questionMessageId,
      page: turn.page,
      wentBack: turn.wentBack,
    };
    const body = await post<{ explanationId?: string | null }>(LEARNING_TURN_ENDPOINT, payload);
    // The server marked the answer's messages as an explanation: the chat shows its feedback buttons.
    if (body.explanationId) this.feed.publish("messages");
  }

  async nextStep(sessionId: string): Promise<void> {
    await post(LEARNING_OUTCOME_ENDPOINT, { signal: "next-step", sessionId } satisfies LearningOutcomePayload);
  }

  async feedback(messageId: string, helped: boolean): Promise<void> {
    await post(LEARNING_OUTCOME_ENDPOINT, { signal: "feedback", messageId, helped } satisfies LearningOutcomePayload);
  }
}

async function post<T = unknown>(url: string, payload: unknown): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body = (await response.json().catch(() => ({}))) as T & { message?: string };
  if (!response.ok) throw new Error(body.message ?? `${url} answered ${response.status}`);
  return body;
}
