import { forLearner } from "@/infrastructure/auth/routeGuard";
import { composePlanPrompt, PromptFileMissing, type PlanPrompt } from "@/infrastructure/tutor/prompt/composePrompt";
import { PLAN_SCHEMA, readPlan } from "@/infrastructure/tutor/prompt/planSchema";
import { availableModels, tutorProviders } from "@/infrastructure/tutor/providers";
import type { PlanPayload, PlanStreamEvent, WireLessonPlan } from "@/infrastructure/tutor/wire";
import type { ConceptService } from "@/application/learning/ConceptService";
import { learning } from "@/infrastructure/learning/server";

/**
 * POST /api/tutor/plan — works out a "Teach me the lesson" session's plan,
 * its red thread, from every page of every source. Streams newline-delimited
 * JSON (see PlanStreamEvent): `note`s with the tutor's thinking as it works,
 * then the `plan`. In development, POST /api/tutor/plan?preview returns the
 * prompt without calling a model.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Planning a long lecture can take a few minutes. 300 seconds is the most
// Vercel's Hobby plan allows; on Pro this can go back up to 600.
export const maxDuration = 300;

// Pictures of pages are usually sent as file ids (see /api/tutor/images); when
// they come inline, a request can carry tens of megabytes. Claude takes 32 MB.
const MAX_BODY_CHARS = 30_000_000;

export const POST = forLearner(async (request) => {
  const raw = await request.text();
  if (raw.length > MAX_BODY_CHARS) {
    return fail(413, "These sources are too long to plan one lesson from. Start a session with fewer of them.");
  }
  let payload: PlanPayload;
  try {
    payload = parse(JSON.parse(raw));
  } catch {
    return fail(400, "The lesson couldn’t be read. Reload the page and try again.");
  }

  const concepts = learning()?.concepts;
  let prompt: PlanPrompt;
  try {
    prompt = await composePlanPrompt(payload, (await concepts?.outline()) ?? []);
  } catch (error) {
    console.error("[tutor] plan prompt:", error);
    return fail(500, error instanceof PromptFileMissing ? error.message : "The tutor’s prompt files couldn’t be read.");
  }

  if (process.env.NODE_ENV !== "production" && new URL(request.url).searchParams.has("preview")) {
    return Response.json({
      ...prompt,
      keys: Object.fromEntries(prompt.keys),
      earlierKeys: Object.fromEntries(prompt.earlierKeys),
      schema: PLAN_SCHEMA,
    });
  }

  const models = availableModels();
  if (models.length === 0) {
    return fail(503, "The tutor isn’t set up yet: add ANTHROPIC_API_KEY to .env.local and restart the dev server.");
  }
  const model = payload.model ? models.find((m) => m.id === payload.model) : models[0];
  if (!model) return fail(400, "That model isn’t available. Pick another one below.");
  const provider = tutorProviders[model.provider];

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: PlanStreamEvent) => controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      for await (const event of provider.plan(model, prompt, PLAN_SCHEMA, request.signal)) {
        if (event.type === "note" || event.type === "error") {
          send(event);
          continue;
        }
        let plan: WireLessonPlan;
        try {
          plan = readPlan(event.text, prompt.keys, prompt.earlierKeys);
        } catch (error) {
          console.error("[tutor] unreadable plan:", error);
          send({ type: "error", message: "The tutor’s plan for this lesson couldn’t be read. Try again." });
          continue;
        }
        send({ type: "plan", plan: await placed(plan, concepts) });
      }
      controller.close();
    },
  });

  return new Response(body, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" },
  });
});

/**
 * The plan with its concepts placed in the shared concept tree: each step's
 * concept ids and each prerequisite's, in place of the paths the model wrote.
 * Without the tree (no service role key, or it fails) the plan goes without them.
 */
async function placed(plan: WireLessonPlan, concepts: ConceptService | undefined): Promise<WireLessonPlan> {
  const strip = (p: WireLessonPlan): WireLessonPlan => ({
    ...p,
    steps: p.steps.map(({ concepts: _drafts, ...step }) => step),
    prerequisites: p.prerequisites?.map(({ conceptPath: _path, ...item }) => item),
  });
  if (!concepts) return strip(plan);
  try {
    const ids = await concepts.placeLesson({
      steps: plan.steps.map((step) => ({ concepts: step.concepts ?? [] })),
      prerequisites: (plan.prerequisites ?? []).map((item) => ({ conceptPath: item.conceptPath ?? [] })),
    });
    return strip({
      ...plan,
      steps: plan.steps.map((step, i) => ({ ...step, conceptIds: ids.steps[i] })),
      prerequisites: plan.prerequisites?.map((item, i) => ({ ...item, conceptId: ids.prerequisites[i] ?? null })),
    });
  } catch (error) {
    console.warn("[learning] plan concepts:", error);
    return strip(plan);
  }
}

function fail(status: number, message: string) {
  return Response.json({ message }, { status });
}

function parse(value: unknown): PlanPayload {
  const p = value as PlanPayload;
  const ok =
    typeof p === "object" &&
    p !== null &&
    (p.model === undefined || typeof p.model === "string") &&
    typeof p.session?.title === "string" &&
    typeof p.session?.modeId === "string" &&
    Array.isArray(p.sources) &&
    p.sources.length > 0 &&
    p.sources.every((s) => typeof s?.id === "string" && typeof s?.title === "string") &&
    (p.earlier === undefined ||
      (Array.isArray(p.earlier) && p.earlier.every((s) => typeof s?.id === "string" && typeof s?.title === "string")));
  if (!ok) throw new Error("Malformed plan payload");
  return p;
}
