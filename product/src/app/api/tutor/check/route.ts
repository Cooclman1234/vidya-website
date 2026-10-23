import { forLearner } from "@/infrastructure/auth/routeGuard";
import { composeCheckPrompt, PromptFileMissing, type StructuredPrompt } from "@/infrastructure/tutor/prompt/composePrompt";
import { CHECK_SCHEMA, readCheck } from "@/infrastructure/tutor/prompt/planSchema";
import { availableModels, tutorProviders } from "@/infrastructure/tutor/providers";
import type { CheckPayload, CheckResponse } from "@/infrastructure/tutor/wire";
import { learning } from "@/infrastructure/learning/server";

/**
 * POST /api/tutor/check — judges the student's answers to a lesson's
 * prerequisite questions (see CheckPayload): one result per question, as
 * JSON. In development, POST /api/tutor/check?preview returns the prompt.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const MAX_BODY_CHARS = 2_000_000;

export const POST = forLearner(async (request, learner) => {
  const raw = await request.text();
  if (raw.length > MAX_BODY_CHARS) return fail(413, "These answers are too long to check.");
  let payload: CheckPayload;
  try {
    payload = parse(JSON.parse(raw));
  } catch {
    return fail(400, "The answers couldn’t be read. Reload the page and try again.");
  }

  let prompt: StructuredPrompt;
  try {
    prompt = await composeCheckPrompt(payload);
  } catch (error) {
    console.error("[tutor] check prompt:", error);
    return fail(500, error instanceof PromptFileMissing ? error.message : "The tutor’s prompt files couldn’t be read.");
  }
  if (process.env.NODE_ENV !== "production" && new URL(request.url).searchParams.has("preview")) {
    return Response.json({ ...prompt, schema: CHECK_SCHEMA });
  }

  const models = availableModels();
  if (models.length === 0) {
    return fail(503, "The tutor isn’t set up yet: add ANTHROPIC_API_KEY to .env.local and restart the dev server.");
  }
  const model = payload.model ? models.find((m) => m.id === payload.model) : models[0];
  if (!model) return fail(400, "That model isn’t available. Pick another one below.");

  for await (const event of tutorProviders[model.provider].plan(model, prompt, CHECK_SCHEMA, request.signal)) {
    if (event.type === "error") return fail(502, event.message);
    if (event.type === "result") {
      try {
        const body: CheckResponse = { results: readCheck(event.text, payload.prerequisites.length) };
        await keep(learner.id, payload, body.results);
        return Response.json(body, { headers: { "cache-control": "no-store" } });
      } catch (error) {
        console.error("[tutor] unreadable check:", error);
        return fail(502, "The answers couldn’t be judged. Try again.");
      }
    }
  }
  return fail(502, "The tutor stopped before judging the answers. Try again.");
});

/** What the check shows about the learner: one characteristic per judged answer. Best effort. */
async function keep(
  userId: string,
  payload: CheckPayload,
  results: { verdict: "understood" | "partly" | "missing"; note: string }[],
): Promise<void> {
  const checks = learning()?.checks;
  if (!checks || !payload.sessionId) return;
  await checks
    .record(userId, {
      sessionId: payload.sessionId,
      items: results.map((result, i) => ({
        concept: payload.prerequisites[i].concept,
        conceptId: payload.prerequisites[i].conceptId ?? null,
        verdict: result.verdict,
        note: result.note,
      })),
    })
    .catch((error) => console.warn("[learning] check:", error));
}

function fail(status: number, message: string) {
  const body: CheckResponse = { message };
  return Response.json(body, { status });
}

function parse(value: unknown): CheckPayload {
  const p = value as CheckPayload;
  const ok =
    typeof p === "object" &&
    p !== null &&
    (p.model === undefined || typeof p.model === "string") &&
    (p.sessionId === undefined || typeof p.sessionId === "string") &&
    typeof p.session?.title === "string" &&
    Array.isArray(p.prerequisites) &&
    p.prerequisites.length > 0 &&
    p.prerequisites.every((item) => typeof item?.concept === "string" && typeof item?.question === "string") &&
    Array.isArray(p.answers) &&
    p.answers.length === p.prerequisites.length &&
    p.answers.every((answer) => typeof answer === "string") &&
    Array.isArray(p.pages);
  if (!ok) throw new Error("Malformed check payload");
  return p;
}
