import Anthropic, { toFile } from "@anthropic-ai/sdk";
import type { TutorModelSpec } from "../models";
import type { PromptPart, StructuredPrompt, TutorPrompt } from "../prompt/composePrompt";
import type { PlanEvent, TutorProvider } from "../providers";
import type { TutorStreamEvent } from "../wire";

/** Server only: Claude models, through the Claude API, with the key from the environment. */

type Effort = "low" | "medium" | "high" | "xhigh" | "max";

/**
 * How each Claude model is called. Models not listed get the defaults.
 * `planEffort` is for working out a lesson's plan, which is worth thinking
 * hard about: every step of the lesson follows it.
 */
const SETTINGS: Record<string, { effort: Effort; planEffort: Effort; fallbacks: boolean }> = {
  "claude-opus-5-5": { effort: "medium", planEffort: "high", fallbacks: true },
  "claude-sonnet-5-5": { effort: "medium", planEffort: "high", fallbacks: true },
  // Haiku has no server-side fallback; the parameter must be left off.
  "claude-haiku-5-5": { effort: "medium", planEffort: "high", fallbacks: false },
  "claude-fable-5-1": { effort: "medium", planEffort: "high", fallbacks: true },
};
const DEFAULTS = { effort: "medium" as Effort, planEffort: "high" as Effort, fallbacks: false };

const fallbacksFor = (settings: { fallbacks: boolean }) =>
  settings.fallbacks ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {};

let client: Anthropic | undefined;

export const anthropicProvider: TutorProvider = {
  id: "anthropic",

  // The SDK only notices a missing key once it sends a request, so look first.
  configured() {
    const env = process.env;
    return Boolean(env.ANTHROPIC_API_KEY || env.ANTHROPIC_AUTH_TOKEN || env.ANTHROPIC_PROFILE);
  },

  stream(model, prompt, signal) {
    return streamClaude(model, prompt, signal);
  },

  plan(model, prompt, schema, signal) {
    return planClaude(model, prompt, schema, signal);
  },

  // Pictures of pages go to the Files API once; prompts then name them by file id.
  async uploadImage(jpeg, seconds, signal) {
    client ??= new Anthropic();
    const file = await client.files.upload(
      { file: await toFile(jpeg, "page.jpg", { type: "image/jpeg" }), expires_in_seconds: seconds },
      { signal },
    );
    return file.id;
  },
};

type Block = Anthropic.Beta.BetaTextBlockParam | Anthropic.Beta.BetaImageBlockParam;

/**
 * The shared prompt as a Claude request. A system prompt can only hold text,
 * so the sources, with their pictures, open the conversation as its first
 * message, followed by a lesson's plan. The instructions, the sources and the
 * plan stay the same turn after turn, so the end of the sources and the plan
 * carry the cache breakpoints; only the conversation after them changes.
 */
function toClaude(prompt: TutorPrompt) {
  const system: Anthropic.Beta.BetaTextBlockParam[] = [{ type: "text", text: prompt.instructions }];
  const material = cached(prompt.sources.map(toBlock));
  if (prompt.plan) material.push({ type: "text", text: prompt.plan, cache_control: { type: "ephemeral" } });
  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content: material }];
  // The conversation starts with the student too; the API joins the two into one turn.
  for (const turn of prompt.history) {
    messages.push({ role: turn.role === "tutor" ? "assistant" : "user", content: turn.text });
  }
  messages.push({ role: "user", content: prompt.latest.map((text) => ({ type: "text", text })) });
  return { system, messages };
}

function toBlock(part: PromptPart): Block {
  if (part.type === "text") return { type: "text", text: part.text };
  const { image } = part;
  return {
    type: "image",
    source:
      "fileId" in image
        ? { type: "file", file_id: image.fileId }
        : { type: "base64", media_type: "image/jpeg", data: image.data },
  };
}

/** Puts a cache breakpoint on the last block. */
function cached(blocks: Block[]): Block[] {
  const last = blocks.pop();
  if (last) blocks.push({ ...last, cache_control: { type: "ephemeral" } });
  return blocks;
}

async function* streamClaude(
  model: TutorModelSpec,
  prompt: TutorPrompt,
  signal: AbortSignal,
): AsyncGenerator<TutorStreamEvent> {
  const settings = SETTINGS[model.id] ?? DEFAULTS;
  const { system, messages } = toClaude(prompt);
  try {
    client ??= new Anthropic();
    const stream = client.beta.messages.stream(
      {
        model: model.id,
        max_tokens: 64000,
        // Thinking is on for these models; effort sets how hard they think.
        output_config: { effort: settings.effort },
        // If a safety classifier declines, retry on the model Anthropic recommends.
        ...fallbacksFor(settings),
        system,
        messages,
      },
      { signal },
    );

    for await (const event of stream) {
      if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
        yield { type: "text", text: event.delta.text };
      }
    }

    const final = await stream.finalMessage();
    logUsage("answer", model, final.usage);
    if (final.stop_reason === "refusal") {
      yield { type: "error", message: "I can’t help with that one. Try asking it another way." };
      return;
    }
    yield { type: "done" };
  } catch (error) {
    if (signal.aborted) return;
    yield { type: "error", message: explain(error, model) };
  }
}

/**
 * Works out a lesson's plan: the whole material in, the plan out as JSON in
 * the given schema. Thinking is summarized and streamed as notes, so the
 * learner can watch the tutor work through the slides.
 */
async function* planClaude(
  model: TutorModelSpec,
  prompt: StructuredPrompt,
  schema: Record<string, unknown>,
  signal: AbortSignal,
): AsyncGenerator<PlanEvent> {
  const settings = SETTINGS[model.id] ?? DEFAULTS;
  try {
    client ??= new Anthropic();
    const stream = client.beta.messages.stream(
      {
        model: model.id,
        max_tokens: 64000,
        thinking: { type: "adaptive", display: "summarized" },
        output_config: {
          effort: prompt.effort === "high" ? settings.planEffort : settings.effort,
          format: { type: "json_schema", schema },
        },
        ...fallbacksFor(settings),
        system: [{ type: "text", text: prompt.instructions }],
        // The sources, with their pictures, can't go in the system prompt (text only).
        messages: [{ role: "user", content: [...cached(prompt.sources.map(toBlock)), { type: "text", text: prompt.request }] }],
      },
      { signal },
    );

    for await (const event of stream) {
      if (event.type === "content_block_delta" && event.delta.type === "thinking_delta") {
        yield { type: "note", text: event.delta.thinking };
      }
    }

    const final = await stream.finalMessage();
    logUsage("plan", model, final.usage);
    if (final.stop_reason === "refusal") {
      yield { type: "error", message: "The tutor couldn’t plan a lesson from these sources." };
      return;
    }
    if (final.stop_reason === "max_tokens") {
      yield { type: "error", message: "The lesson plan came out too long. Try a session with fewer sources." };
      return;
    }
    const text = final.content.flatMap((block) => (block.type === "text" ? [block.text] : [])).join("");
    yield { type: "result", text };
  } catch (error) {
    if (signal.aborted) return;
    yield { type: "error", message: explain(error, model) };
  }
}

/** Development only: what a request cost, and how much of it came from the prompt cache. */
function logUsage(what: string, model: TutorModelSpec, usage: Anthropic.Beta.BetaUsage) {
  if (process.env.NODE_ENV === "production") return;
  console.info(
    `[tutor] ${what} on ${model.id}: input ${usage.input_tokens}, cache write ${usage.cache_creation_input_tokens ?? 0}, cache read ${usage.cache_read_input_tokens ?? 0}, output ${usage.output_tokens}`,
  );
}

function explain(error: unknown, model: TutorModelSpec): string {
  if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
    return "The tutor’s API key was rejected. Check ANTHROPIC_API_KEY in .env.local.";
  }
  if (error instanceof Anthropic.NotFoundError) {
    return `${model.label} isn’t available to this API key. Pick another model below.`;
  }
  if (error instanceof Anthropic.RateLimitError) {
    return "The tutor is busy right now. Wait a moment and ask again.";
  }
  if (error instanceof Anthropic.BadRequestError) {
    console.error(`[tutor] ${model.id} bad request:`, error.message);
    return "The tutor couldn’t take this question. If the sources are very long, try leaving some out of the chat.";
  }
  if (error instanceof Anthropic.APIConnectionError) {
    return "The tutor couldn’t be reached. Check the connection and ask again.";
  }
  if (error instanceof Anthropic.APIError) {
    console.error(`[tutor] ${model.id} API error ${error.status}:`, error.message);
    return "The tutor had a problem answering. Ask again in a moment.";
  }
  console.error("[tutor]", error);
  return "Something went wrong while answering. Try asking again.";
}
