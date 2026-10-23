import { forLearner } from "@/infrastructure/auth/routeGuard";
import { learning } from "@/infrastructure/learning/server";
import type { LearningOutcomePayload } from "@/infrastructure/tutor/wire";

/**
 * POST /api/learning/outcome — how an explanation landed, as the learner
 * showed it: going on to the next step, or "That helped" / "Still unclear".
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = forLearner(async (request, learner) => {
  const services = learning();
  if (!services) return Response.json({ recorded: false });

  let p: LearningOutcomePayload;
  try {
    p = (await request.json()) as LearningOutcomePayload;
  } catch {
    return Response.json({ message: "The outcome couldn’t be read." }, { status: 400 });
  }

  try {
    if (p?.signal === "next-step" && typeof p.sessionId === "string") {
      await services.explanations.nextStep(learner.id, p.sessionId);
      return Response.json({ recorded: true });
    }
    if (p?.signal === "feedback" && typeof p.messageId === "string" && typeof p.helped === "boolean") {
      return Response.json({ recorded: await services.explanations.feedback(learner.id, p.messageId, p.helped) });
    }
  } catch (error) {
    console.error("[learning] outcome:", error);
    return Response.json({ message: "The outcome couldn’t be kept." }, { status: 500 });
  }
  return Response.json({ message: "The outcome couldn’t be read." }, { status: 400 });
});
