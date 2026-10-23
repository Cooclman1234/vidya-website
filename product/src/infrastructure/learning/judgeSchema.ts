import { EXPLANATION_STYLES, type ConceptPath, type ExplanationStyle, type Outcome } from "@/core/learning/learning";
import type { TurnJudgement } from "@/application/learning/ports";
import { CONCEPT_PATH, readPath } from "../tutor/prompt/planSchema";

/** Server only. The shape the judge answers in (structured output), and how it is read. */

export const JUDGE_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  required: ["previous_outcome", "is_explanation", "explains", "assumes", "situation", "material", "style", "language", "based_on"],
  properties: {
    previous_outcome: {
      type: "string",
      enum: ["understood", "partly", "not-understood", "not-shown"],
      description: "How the previous explanation landed, as the student's new message shows it; not-shown when it doesn't show (or there was none).",
    },
    is_explanation: { type: "boolean", description: "Whether the tutor's answer explains an idea." },
    explains: { type: "array", items: { type: "object", additionalProperties: false, required: ["path"], properties: { path: CONCEPT_PATH } } },
    assumes: { type: "array", items: { type: "object", additionalProperties: false, required: ["path"], properties: { path: CONCEPT_PATH } } },
    situation: { type: "string", description: "The trouble it answers, in general terms." },
    material: { type: "string", description: "What the open page already said about it, in short; empty without a page." },
    style: { type: "string", enum: [...EXPLANATION_STYLES] },
    language: { type: "string", description: "Two-letter language code of the answer." },
    based_on: { type: "integer", description: "The number of the shared example it adapted, or 0." },
  },
};

interface RawJudgement {
  previous_outcome?: string | null;
  is_explanation?: boolean;
  explains?: { path: { name: string; definition: string }[] }[];
  assumes?: { path: { name: string; definition: string }[] }[];
  situation?: string;
  material?: string;
  style?: string;
  language?: string;
  based_on?: number;
}

const OUTCOMES: readonly Outcome[] = ["understood", "partly", "not-understood"];

export function readJudgement(json: string, p: { hadPrevious: boolean; wentBack: boolean; offered: number }): TurnJudgement {
  const raw = JSON.parse(json) as RawJudgement;
  const paths = (list: RawJudgement["explains"], max: number): ConceptPath[] =>
    (list ?? []).map((c) => readPath(c.path)).filter((path) => path.length >= 1).slice(0, max);

  let previous: TurnJudgement["previous"] = null;
  if (p.hadPrevious) {
    const said = OUTCOMES.find((o) => o === raw.previous_outcome) ?? null;
    // Going back to an earlier slide says the previous explanation didn't fully land.
    const outcome = p.wentBack && (said === null || said === "understood") ? "partly" : said;
    if (outcome) previous = { outcome, signal: p.wentBack ? "went-back" : "follow-up" };
  }

  const explains = paths(raw.explains, 3);
  const situation = String(raw.situation ?? "").trim().slice(0, 300);
  if (!raw.is_explanation || explains.length === 0 || !situation) return { previous, explanation: null };
  const basedOn = Number(raw.based_on);
  return {
    previous,
    explanation: {
      explains,
      assumes: paths(raw.assumes, 4),
      situation,
      material: String(raw.material ?? "").trim().slice(0, 600),
      style: (EXPLANATION_STYLES as readonly string[]).includes(String(raw.style)) ? (raw.style as ExplanationStyle) : "step-by-step",
      language: /^[a-z]{2}$/.test(String(raw.language ?? "")) ? String(raw.language) : "en",
      basedOn: Number.isInteger(basedOn) && basedOn >= 1 && basedOn <= p.offered ? basedOn : null,
    },
  };
}
