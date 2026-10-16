/**
 * Every model the tutor can answer with, and which provider serves it. The
 * chat's model picker lists them all; a model can only be picked when its
 * provider is set up (has its API key).
 *
 * To add a model from a provider that already exists, add a line here (and
 * its settings in that provider). To add a provider, implement TutorProvider
 * (./providers) and register it there.
 */
export interface TutorModelSpec {
  /** Sent to the provider's API as the model name. */
  id: string;
  label: string;
  description: string;
  /** A key in `tutorProviders`. */
  provider: string;
}

/**
 * The main teacher model: the one that answers until the learner picks
 * another. Set TUTOR_DEFAULT_MODEL in .env.local to change it without
 * touching code.
 */
export const DEFAULT_TUTOR_MODEL = "claude-opus-5-5";

export const TUTOR_MODELS: readonly TutorModelSpec[] = [
  {
    id: "claude-opus-5-5",
    label: "Claude Opus 5.5",
    description: "Deep and careful.",
    provider: "anthropic",
  },
  {
    id: "claude-sonnet-5-5",
    label: "Claude Sonnet 5.5",
    description: "Quicker and half the price of Opus. Good for everyday questions.",
    provider: "anthropic",
  },
  {
    id: "claude-haiku-5-5",
    label: "Claude Haiku 5.5",
    description: "The fastest and cheapest, for definitions and quick checks.",
    provider: "anthropic",
  },
  {
    id: "claude-fable-5-1",
    label: "Claude Fable 5.1",
    description: "The most capable, for the hardest material. Slower, and 2.5× the price of Opus.",
    provider: "anthropic",
  },
];
