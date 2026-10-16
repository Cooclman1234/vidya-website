import Anthropic from "@anthropic-ai/sdk";
import type { TutorModelSpec } from "../models";
import type { TutorPrompt } from "../prompt/composePrompt";
import type { TutorProvider } from "../providers";
import type { TutorStreamEvent } from "../wire";

/** Server only: Claude models, through the Claude API, with the key from the environment. */

type Effort = "low" | "medium" | "high" | "xhigh" | "max";

/** How each Claude model is called. Models not listed get the defaults. */
const SETTINGS: Record<string, { effort: Effort; fallbacks: boolean }> = {
  "claude-opus-5-5": { effort: "medium", fallbacks: true },
  "claude-sonnet-5-5": { effort: "medium", fallbacks: true },
  // Haiku has no server-side fallback; the parameter must be left off.
  "claude-haiku-5-5": { effort: "medium", fallbacks: false },
  "claude-fable-5-1": { effort: "medium", fallbacks: true },
};
const DEFAULTS = { effort: "medium" as Effort, fallbacks: false };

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
};

/**
 * The shared prompt as a Claude request. The instructions and the sources
 * come first and stay the same turn after turn, so the sources carry the
 * cache breakpoint; only the conversation after them changes.
 */
function toClaude(prompt: TutorPrompt) {
  const system: Anthropic.Beta.BetaTextBlockParam[] = [
    { type: "text", text: prompt.instructions },
    { type: "text", text: prompt.sources, cache_control: { type: "ephemeral" } },
  ];
  const messages: Anthropic.Beta.BetaMessageParam[] = prompt.history.map((turn) => ({
    role: turn.role === "tutor" ? "assistant" : "user",
    content: turn.text,
  }));
  messages.push({ role: "user", content: prompt.latest.map((text) => ({ type: "text", text })) });
  return { system, messages };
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
        ...(settings.fallbacks ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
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
