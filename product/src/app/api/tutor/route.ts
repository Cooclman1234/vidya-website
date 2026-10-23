import { forLearner } from "@/infrastructure/auth/routeGuard";
import type { SharedExplanation } from "@/core/learning/learning";
import { signAnswer } from "@/infrastructure/learning/receipts";
import { learning } from "@/infrastructure/learning/server";
import { AnswerParts } from "@/infrastructure/tutor/prompt/answerParts";
import { composePrompt, PromptFileMissing, type TutorPrompt } from "@/infrastructure/tutor/prompt/composePrompt";
import { availableModels, catalogue, tutorProviders } from "@/infrastructure/tutor/providers";
import type { TutorModelsResponse, TutorPayload, TutorStreamEvent, WireLesson } from "@/infrastructure/tutor/wire";

/**
 * GET  /api/tutor — every model, the default first, each marked available
 *                   when its provider's key is set.
 * POST /api/tutor — one answer from the chosen model, streamed as
 *                   newline-delimited JSON (see TutorStreamEvent). The system
 *                   prompt comes from /prompts and is the same for every model.
 *                   In development, POST /api/tutor?preview returns that prompt.
 *
 * API keys never leave the server.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Pictures of pages are usually sent as file ids (see /api/tutor/images); when
// they come inline, a request can carry tens of megabytes. Claude takes 32 MB.
const MAX_BODY_CHARS = 30_000_000;
const MAX_QUESTION_CHARS = 20_000;

export const GET = forLearner(() => {
  const body: TutorModelsResponse = {
    models: catalogue().map(({ id, label, description, available }) => ({ id, label, description, available })),
  };
  return Response.json(body, { headers: { "cache-control": "no-store" } });
});

export const POST = forLearner(async (request, learner) => {
  const raw = await request.text();
  if (raw.length > MAX_BODY_CHARS) {
    return fail(413, "These sources are too long to send in one question. Leave some out of the chat and ask again.");
  }
  let payload: TutorPayload;
  try {
    payload = parse(JSON.parse(raw));
  } catch {
    return fail(400, "The question couldn’t be read. Reload the page and ask again.");
  }

  // Explanations that worked for other learners, for the tutor to adapt. Best effort.
  const shared = await sharedFor(learner.id, payload);

  let prompt: TutorPrompt;
  try {
    prompt = await composePrompt(payload, shared);
  } catch (error) {
    console.error("[tutor] prompt:", error);
    return fail(500, error instanceof PromptFileMissing ? error.message : "The tutor’s prompt files couldn’t be read.");
  }

  // Development only: POST /api/tutor?preview returns the prompt instead of an
  // answer, to check prompt edits without calling (or paying for) a model.
  if (process.env.NODE_ENV !== "production" && new URL(request.url).searchParams.has("preview")) {
    return Response.json({ ...prompt, keys: Object.fromEntries(prompt.keys) });
  }

  const models = availableModels();
  if (models.length === 0) {
    return fail(503, "The tutor isn’t set up yet: add ANTHROPIC_API_KEY to .env.local and restart the dev server.");
  }
  const model = payload.model ? models.find((m) => m.id === payload.model) : models[0];
  if (!model) {
    return fail(400, "That model isn’t available. Pick another one below.");
  }
  const provider = tutorProviders[model.provider];

  const encoder = new TextEncoder();
  const parts = new AnswerParts(prompt.keys, prompt.steps);
  const offered = shared.map((e) => e.id);
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      // Every text event, joined: what the receipt vouches for.
      let said = "";
      const send = (event: TutorStreamEvent) => {
        if (event.type === "text") said += event.text;
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };
      for await (const event of provider.stream(model, prompt, request.signal)) {
        // The model's page and step markers become `part` and `step` events; see answerParts.ts.
        if (event.type === "text") {
          parts.push(event.text).forEach(send);
        } else if (event.type === "done") {
          parts.flush().forEach(send);
          const issuedAt = Date.now();
          const receipt = signAnswer({
            userId: learner.id,
            sessionId: payload.sessionId,
            threadId: payload.thread.id,
            modelId: model.id,
            question: payload.question,
            said,
            offered,
            issuedAt,
          });
          if (receipt) send({ type: "receipt", receipt, issuedAt, offered, modelId: model.id });
          send(event);
        } else {
          send(event);
        }
      }
      controller.close();
    },
  });

  return new Response(body, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" },
  });
});

/**
 * In a lesson, the concepts of the step the learner is on; elsewhere, those
 * of the chat's latest explanation (ExplanationService decides). Only when
 * the learner may be stuck: not for the lesson's closing turn.
 */
async function sharedFor(userId: string, p: TutorPayload): Promise<SharedExplanation[]> {
  const services = learning();
  if (!services || p.lesson?.move === "finish") return [];
  const step = p.lesson ? p.lesson.plan.steps[p.lesson.position] : undefined;
  return services.explanations
    .sharedFor(userId, { sessionId: p.sessionId, threadId: p.thread.id, conceptIds: step?.conceptIds })
    .catch((error) => {
      console.warn("[learning] shared explanations:", error);
      return [];
    });
}

function fail(status: number, message: string) {
  return Response.json({ message }, { status });
}

/** Checks the shape before anything reaches the prompt. */
function parse(value: unknown): TutorPayload {
  const p = value as TutorPayload;
  const ok =
    typeof p === "object" &&
    p !== null &&
    (p.model === undefined || typeof p.model === "string") &&
    typeof p.sessionId === "string" &&
    typeof p.question === "string" &&
    p.question.trim().length > 0 &&
    p.question.length <= MAX_QUESTION_CHARS &&
    typeof p.session?.title === "string" &&
    typeof p.session?.modeId === "string" &&
    typeof p.thread?.id === "string" &&
    Array.isArray(p.sources) &&
    Array.isArray(p.attached) &&
    p.attached.every((a) => typeof a?.sourceId === "string" && typeof a?.text === "string" && Number.isInteger(a?.number)) &&
    p.sources.every((s) => typeof s?.id === "string" && typeof s?.title === "string") &&
    Array.isArray(p.history) &&
    p.history.every((m) => (m?.role === "tutor" || m?.role === "learner") && typeof m.body === "string") &&
    (p.lesson === undefined || validLesson(p.lesson));
  if (!ok) throw new Error("Malformed tutor payload");
  return p;
}

function validLesson(l: WireLesson): boolean {
  return (
    (l.move === "explain" || l.move === "reply" || l.move === "finish") &&
    Number.isInteger(l.position) &&
    Array.isArray(l.plan?.steps) &&
    l.plan.steps.length > 0 &&
    l.plan.steps.every((s) => typeof s?.sourceId === "string" && Number.isInteger(s?.number) && typeof s?.title === "string") &&
    Array.isArray(l.plan.skipped)
  );
}
