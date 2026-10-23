/**
 * What Vidya learns about learners, and what it keeps of what worked: the
 * vocabulary of the shared concept tree, explanations and their outcomes.
 * See supabase/migrations for how each is stored.
 */

/**
 * Where a concept sits in the shared concept tree, from the broadest field
 * down to the concept itself, e.g. Statistics › Parameter estimation ›
 * Maximum likelihood. A concept is one idea that one question can check.
 */
export type ConceptPath = readonly { name: string; definition: string }[];

/** How an explanation landed with the learner it was written for. */
export type Outcome = "understood" | "partly" | "not-understood";

/**
 * What showed it: going on to the next step (understood); asking about it
 * again, or the tutor going back to an earlier slide (judged); the learner's
 * own "That helped / Still unclear"; a later question on the same concept.
 */
export type OutcomeSignal = "next-step" | "follow-up" | "went-back" | "feedback" | "later-check";

export const EXPLANATION_STYLES = [
  "analogy",
  "worked-example",
  "step-by-step",
  "contrast",
  "visual",
  "definition",
] as const;
export type ExplanationStyle = (typeof EXPLANATION_STYLES)[number];

/** What a tutor's turn was, once judged: what it explained, for which trouble, how. */
export interface ExplanationDraft {
  explains: readonly ConceptPath[];
  /** What it takes as known; it is only offered to learners who know these. */
  assumes: readonly ConceptPath[];
  /** The trouble, in general terms ("confuses the estimator with the estimate"), not the learner's words. */
  situation: string;
  /** What the slide or source already said, in short: the explanation is another angle on it. */
  material: string;
  style: ExplanationStyle;
  /** e.g. "en", "de". */
  language: string;
}

/** Another learner's explanation that worked, offered to the tutor as an example to adapt. */
export interface SharedExplanation {
  id: string;
  situation: string;
  material: string | null;
  taughtIn: string | null;
  style: string | null;
  language: string;
  body: string;
  /** "Worked for 32 of 40": each learner's latest outcome counts once. */
  worked: number;
  tried: number;
}

/** How a judged prerequisite answer showed the learner stands on a concept. */
export type CheckVerdict = "understood" | "partly" | "missing";
