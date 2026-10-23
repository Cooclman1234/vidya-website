import type { ConceptPath, WireLessonPlan } from "../wire";
import type { MarkerSource } from "./answerParts";

/**
 * Server only. The shape the model writes a lesson's plan in (structured
 * output), and how it is checked and turned into a WireLessonPlan. The model
 * names slides by source key and number, as in its page markers ("S1", 4).
 */

const text = (description: string) => ({ type: "string", description });

/**
 * A concept's place in the shared concept tree, from the broadest field down
 * to the concept itself, each with what you know once you understand it.
 */
export const CONCEPT_PATH = {
  type: "array",
  description:
    "Where the concept sits in a tree of everything that can be learnt, from the broadest field down to the concept itself, 2 to 6 levels, e.g. Statistics > Parameter estimation > Maximum likelihood. Reuse the names in <concept_tree> wherever they fit. The last entry is the concept: one idea that one question can check.",
  items: {
    type: "object",
    additionalProperties: false,
    required: ["name", "definition"],
    properties: {
      name: text("The concept's usual name, short, in English, e.g. 'Maximum likelihood estimation'."),
      definition: text("One sentence: what you know once you understand it."),
    },
  },
};

const slideRef = {
  source: text("The source's key from <sources>, e.g. S1."),
  slide: { type: "integer", description: "The slide or page number in that source (1-based)." },
};

export const PLAN_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  required: ["destination", "assumes", "prerequisites", "steps", "skipped", "builds", "order_note", "story"],
  properties: {
    destination: text("What the whole lesson is about, and what the student should understand or be able to do by the end."),
    assumes: text("What the student must already know for the first slides to make sense."),
    prerequisites: {
      type: "array",
      description:
        "What this lecture builds on that the student must already understand, each with an open question that checks it. One per concept, as many as it really leans on; empty when it builds on nothing (e.g. a first lecture).",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["concept", "concept_path", "needed_for", "question", "taught_in_source", "taught_in_slide", "taught_where"],
        properties: {
          concept: text("The concept, in a few words, e.g. 'Inner and outer joins'."),
          concept_path: CONCEPT_PATH,
          needed_for: text("Which slides of this lecture need it (source key and slide), and for what."),
          question: text(
            "One open question that checks the student understands it, answered in their own words in a few sentences. No hints, no options to choose from.",
          ),
          taught_in_source: text("The key (E1, E2, …) of the earlier material that teaches it, or an empty string when none does."),
          taught_in_slide: { type: "integer", description: "The slide of that material that teaches it best; 0 when none does." },
          taught_where: text(
            "When no earlier material teaches it: where it is usually learnt, e.g. 'an introductory SQL course: SELECT and JOIN'. Otherwise the earlier lecture's title.",
          ),
        },
      },
    },
    steps: {
      type: "array",
      description: "The route, in teaching order: one step per slide.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["source", "slide", "title", "purpose", "builds_on", "leads_to", "point_at", "concepts"],
        properties: {
          ...slideRef,
          title: text("A short name for what this step teaches."),
          concepts: {
            type: "array",
            description: "The one to three concepts this step teaches, each as its path in the concept tree.",
            items: { type: "object", additionalProperties: false, required: ["path"], properties: { path: CONCEPT_PATH } },
          },
          purpose: text("What the student should understand after this step."),
          builds_on: text("How this slide follows from the steps before it: what it needs from them and why it comes now. For the first step, how it starts from what the student already knows."),
          leads_to: text("What this slide sets up for the steps after it."),
          point_at: text("What to point at on the slide while explaining it: a bullet, a formula, a diagram, an example."),
        },
      },
    },
    skipped: {
      type: "array",
      description: "Slides left out of the route, such as a title slide, an agenda or a repeat, each with the reason.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["source", "slide", "reason"],
        properties: { ...slideRef, reason: text("Why this slide is not its own step.") },
      },
    },
    builds: {
      type: "array",
      description:
        "Every run of slides that build up one slide step by step (the build attribute in <sources>, and any run it missed), and how the lesson takes it.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["source", "first_slide", "last_slide", "about", "taught"],
        properties: {
          source: text("The source's key from <sources>, e.g. S1."),
          first_slide: { type: "integer", description: "The first slide of the build." },
          last_slide: { type: "integer", description: "The last slide of the build." },
          about: text("The one aspect every slide of the build is about, in a few words, e.g. 'the lost update problem'."),
          taught: {
            type: "string",
            enum: ["step_by_step", "last_slide"],
            description: "step_by_step: one route step per slide. last_slide: one route step, on the build's last slide.",
          },
        },
      },
    },
    order_note: text("Whether the route keeps the slides' order or changes it, and why."),
    story: text("The red thread in a few sentences: the destination, and how each part of the route leads to the next."),
  },
};

interface RawRef {
  source: string;
  slide: number;
}

type RawPath = { name: string; definition: string }[];

interface RawPlan {
  destination: string;
  assumes: string;
  steps: (RawRef & {
    title: string;
    purpose: string;
    builds_on: string;
    leads_to: string;
    point_at: string;
    concepts?: { path: RawPath }[];
  })[];
  skipped: (RawRef & { reason: string })[];
  builds?: { source: string; first_slide: number; last_slide: number; about: string; taught: string }[];
  prerequisites?: {
    concept: string;
    concept_path?: RawPath;
    needed_for: string;
    question: string;
    taught_in_source: string;
    taught_in_slide: number;
    taught_where: string;
  }[];
  order_note: string;
  story: string;
}

/** The most prerequisite questions a plan keeps. */
const MAX_PREREQUISITES = 12;

/**
 * The model's plan as a WireLessonPlan. Steps on slides that don't exist are
 * dropped, and so are repeats of a slide already on the route. Throws when
 * nothing usable is left.
 */
export function readPlan(
  json: string,
  keys: ReadonlyMap<string, MarkerSource>,
  earlierKeys: ReadonlyMap<string, MarkerSource> = new Map(),
): WireLessonPlan {
  const raw = JSON.parse(json) as RawPlan;
  const resolve = (ref: RawRef) => {
    const source = keys.get(String(ref.source).trim().toUpperCase());
    const number = Number(ref.slide);
    if (!source || !Number.isInteger(number) || number < 1) return null;
    // A source without pages (a note, a text file) is one "page".
    if (number > Math.max(source.count, 1)) return null;
    return { sourceId: source.sourceId, number };
  };

  const seen = new Set<string>();
  const steps = (raw.steps ?? []).flatMap((step) => {
    const at = resolve(step);
    if (!at || seen.has(`${at.sourceId}/${at.number}`)) return [];
    seen.add(`${at.sourceId}/${at.number}`);
    return [
      {
        ...at,
        title: step.title,
        purpose: step.purpose,
        connection: step.builds_on,
        leadsTo: step.leads_to,
        pointAt: step.point_at,
        concepts: (step.concepts ?? []).map((c) => readPath(c.path)).filter((path) => path.length > 0).slice(0, 3),
      },
    ];
  });
  if (steps.length === 0) throw new Error("The plan has no steps on slides that exist.");

  const skipped = (raw.skipped ?? []).flatMap((page) => {
    const at = resolve(page);
    return at && !seen.has(`${at.sourceId}/${at.number}`) ? [{ ...at, reason: page.reason }] : [];
  });

  const builds = (raw.builds ?? []).flatMap((build) => {
    const first = resolve({ source: build.source, slide: build.first_slide });
    const last = resolve({ source: build.source, slide: build.last_slide });
    if (!first || !last || first.sourceId !== last.sourceId || last.number <= first.number) return [];
    const taught = build.taught === "last_slide" ? ("on its last slide" as const) : ("step by step" as const);
    return [{ sourceId: first.sourceId, first: first.number, last: last.number, about: build.about ?? "", taught }];
  });

  const prerequisites = (raw.prerequisites ?? [])
    .filter((item) => item.concept?.trim() && item.question?.trim())
    // A safety cap: a check longer than this is no longer a check.
    .slice(0, MAX_PREREQUISITES)
    .map((item) => {
      const source = earlierKeys.get(String(item.taught_in_source ?? "").trim().toUpperCase());
      const number = Number(item.taught_in_slide);
      const taughtIn =
        source && Number.isInteger(number) && number >= 1 && number <= Math.max(source.count, 1)
          ? { sourceId: source.sourceId, number }
          : null;
      return {
        concept: item.concept.trim(),
        neededFor: item.needed_for ?? "",
        question: item.question.trim(),
        taughtIn,
        taughtWhere: item.taught_where ?? "",
        conceptPath: readPath(item.concept_path),
      };
    });

  return {
    destination: raw.destination ?? "",
    assumes: raw.assumes ?? "",
    orderNote: raw.order_note ?? "",
    story: raw.story ?? "",
    steps,
    skipped,
    builds,
    prerequisites,
  };
}

/** A concept path as the model wrote it, cleaned: named entries only, at most six. */
export function readPath(raw: RawPath | undefined): ConceptPath {
  return (raw ?? [])
    .map((node) => ({ name: String(node?.name ?? "").trim(), definition: String(node?.definition ?? "").trim() }))
    .filter((node) => node.name)
    .slice(0, 6);
}

/** The shape the model judges the prerequisite check in: one result per question, in order. */
export const CHECK_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  required: ["results"],
  properties: {
    results: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["question", "verdict", "note", "feedback"],
        properties: {
          question: { type: "integer", description: "The question's number." },
          verdict: {
            type: "string",
            enum: ["understood", "partly", "missing"],
            description: "understood: the answer shows the idea; partly: some of it, with a gap or a mistake; missing: not there, or wrong.",
          },
          note: text("One sentence on what was right and what was missing, for the tutor's notes."),
          feedback: text(
            "Your feedback to the student, 2 to 5 sentences: what they got right, then what to correct or add, ending with the understanding the lecture needs. Plain and kind; no praise words, no grades.",
          ),
        },
      },
    },
  },
};

/** The model's judgement as one result per question, in order; questions it skipped count as missing. */
export function readCheck(
  json: string,
  count: number,
): { verdict: "understood" | "partly" | "missing"; note: string; feedback: string }[] {
  const raw = JSON.parse(json) as { results?: { question: number; verdict: string; note: string; feedback?: string }[] };
  return Array.from({ length: count }, (_, i) => {
    const found = raw.results?.find((r) => Number(r.question) === i + 1);
    const verdict = found?.verdict === "understood" || found?.verdict === "partly" ? found.verdict : "missing";
    return { verdict, note: found?.note ?? "", feedback: found?.feedback ?? found?.note ?? "" };
  });
}
