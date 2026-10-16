import { anthropicProvider } from "./claude/anthropicProvider";
import { DEFAULT_TUTOR_MODEL, TUTOR_MODELS, type TutorModelSpec } from "./models";
import type { TutorPrompt } from "./prompt/composePrompt";
import type { TutorStreamEvent } from "./wire";

/**
 * Server only. A company whose models can answer as the tutor. Each provider
 * keeps its own API key in the environment and turns the shared tutor prompt
 * (built from /prompts, the same for every model) into its own API's request.
 */
export interface TutorProvider {
  readonly id: string;
  /** Whether its credentials are set, so its models can be picked. */
  configured(): boolean;
  /**
   * Streams the answer as `text` events, then `done`; or ends with an `error`
   * the learner can read, after which any text so far is thrown away.
   */
  stream(model: TutorModelSpec, prompt: TutorPrompt, signal: AbortSignal): AsyncGenerator<TutorStreamEvent>;
}

export const tutorProviders: Readonly<Record<string, TutorProvider>> = {
  [anthropicProvider.id]: anthropicProvider,
  // e.g. [openAiProvider.id]: openAiProvider,
};

export type CatalogueModel = TutorModelSpec & { available: boolean };

/** The main teacher model's id: TUTOR_DEFAULT_MODEL if set, else DEFAULT_TUTOR_MODEL. */
export function defaultModelId(): string {
  return process.env.TUTOR_DEFAULT_MODEL?.trim() || DEFAULT_TUTOR_MODEL;
}

/** Every model, the default first, each marked with whether it can answer now. */
export function catalogue(): CatalogueModel[] {
  const first = defaultModelId();
  return [...TUTOR_MODELS]
    .sort((a, b) => Number(b.id === first) - Number(a.id === first))
    .map((m) => ({ ...m, available: Boolean(tutorProviders[m.provider]?.configured()) }));
}

/** The models that can answer right now, the default first. */
export function availableModels(): CatalogueModel[] {
  return catalogue().filter((m) => m.available);
}
