import { forLearner } from "@/infrastructure/auth/routeGuard";
import { verifyAnswer } from "@/infrastructure/learning/receipts";
import { learning } from "@/infrastructure/learning/server";
import type { LearningTurnPayload } from "@/infrastructure/tutor/wire";

/**
 * POST /api/learning/turn — the browser reports a tutor's answer once it is
 * saved. The answer's receipt shows it is what the tutor route said; then the
 * turn is judged and kept (see ExplanationService.recordTurn). Answers
 * { explanationId }, null when the answer explained nothing.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const MAX_BODY_CHARS = 400_000;

export const POST = forLearner(async (request, learner) => {
  const services = learning();
  if (!services) return Response.json({ explanationId: null, skipped: "not set up" });

  const raw = await request.text();
  if (raw.length > MAX_BODY_CHARS) return fail(413, "This answer is too long to keep.");
  let p: LearningTurnPayload;
  try {
    p = parse(JSON.parse(raw));
  } catch {
    return fail(400, "The turn couldn’t be read.");
  }

  const genuine = verifyAnswer(
    {
      userId: learner.id,
      sessionId: p.sessionId,
      threadId: p.threadId,
      modelId: p.modelId,
      question: p.question,
      said: p.said,
      offered: p.offered,
      issuedAt: p.issuedAt,
    },
    p.receipt,
  );
  if (!genuine) return fail(403, "This answer’s receipt doesn’t match.");

  try {
    const result = await services.explanations.recordTurn(learner.id, {
      sessionId: p.sessionId,
      threadId: p.threadId,
      sessionTitle: p.sessionTitle,
      question: p.question,
      answer: p.said,
      modelId: p.modelId,
      page: p.page,
      wentBack: p.wentBack,
      offered: p.offered,
      messageIds: p.messageIds,
      questionMessageId: p.questionMessageId,
    });
    return Response.json(result);
  } catch (error) {
    console.error("[learning] turn:", error);
    return fail(500, "The turn couldn’t be kept.");
  }
});

function fail(status: number, message: string) {
  return Response.json({ message }, { status });
}

function parse(value: unknown): LearningTurnPayload {
  const p = value as LearningTurnPayload;
  const text = (v: unknown, max: number) => typeof v === "string" && v.length <= max;
  const ok =
    typeof p === "object" &&
    p !== null &&
    text(p.sessionId, 200) &&
    text(p.threadId, 50) &&
    text(p.sessionTitle, 200) &&
    text(p.question, 20_000) &&
    text(p.said, 200_000) &&
    p.said.trim().length > 0 &&
    text(p.modelId, 100) &&
    Array.isArray(p.offered) &&
    p.offered.every((id) => text(id, 50)) &&
    Number.isFinite(p.issuedAt) &&
    text(p.receipt, 200) &&
    Array.isArray(p.messageIds) &&
    p.messageIds.length <= 50 &&
    p.messageIds.every((id) => text(id, 100)) &&
    (p.questionMessageId === null || text(p.questionMessageId, 100)) &&
    (p.page === null || (text(p.page?.label, 300) && text(p.page?.text, 50_000))) &&
    typeof p.wentBack === "boolean";
  if (!ok) throw new Error("Malformed turn");
  return p;
}
