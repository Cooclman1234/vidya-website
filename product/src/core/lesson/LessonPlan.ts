import type { Codec, Id, Identifiable } from "../shared/types";
import type { SourceLocation } from "../chat/SourceFocus";

/**
 * One step of a lesson's red thread: one slide (or page), taught in one go.
 * Steps are in teaching order, which may differ from the slides' order.
 */
export interface LessonStep {
  /** A short name for what this step teaches, e.g. "Why eigenvectors keep their direction". */
  title: string;
  sourceId: Id;
  /** The slide this step is taught with. */
  location: SourceLocation;
  /** What the student should understand after this step. */
  purpose: string;
  /** How it follows from the steps before it: what it builds on, why it comes now. */
  connection: string;
  /** What it sets up for the steps after it. */
  leadsTo: string;
  /** What to point at on the slide while explaining (a bullet, a formula, a diagram). */
  pointAt: string;
  /**
   * The concepts this step teaches, in the shared concept tree (placed by the
   * server when the plan was made). Absent in plans made before concepts.
   */
  conceptIds?: readonly string[];
}

/** A slide the plan leaves out of the route, and why (a title slide, an agenda, a repeat). */
export interface SkippedPage {
  sourceId: Id;
  location: SourceLocation;
  reason: string;
}

/**
 * A run of slides that build up one slide step by step (animation steps
 * exported as slides), all about one aspect, and how the lesson takes it.
 */
export interface LessonBuild {
  sourceId: Id;
  /** The first and last slide of the run (1-based). */
  first: number;
  last: number;
  /** The one aspect every slide of the run is about, e.g. "the lost update problem". */
  about: string;
  /** Walked slide by slide, or taught once on its last slide. */
  taught: "step by step" | "on its last slide";
}

/**
 * Something the lecture builds on that the student should already know,
 * found in the earlier material (or named, when it isn't there), and the
 * open question that checks it.
 */
export interface LessonPrerequisite {
  /** e.g. "Inner and outer joins". */
  concept: string;
  /** Which slides of this lecture need it, and for what. */
  neededFor: string;
  /** An open question; the student answers it in their own words. */
  question: string;
  /** Where it is taught in the earlier material in the course folder, if it is. */
  taughtIn: { sourceId: Id; location: SourceLocation } | null;
  /** Where it is taught otherwise, e.g. "an introductory SQL course: SELECT and JOIN". */
  taughtWhere: string;
  /** The concept it was matched to in the shared concept tree; absent in plans made before concepts. */
  conceptId?: string | null;
}

/** How the student's answer to one prerequisite question was judged. */
export interface PrerequisiteResult {
  verdict: "understood" | "partly" | "missing";
  /** One sentence on what was right or missing (for the tutor's notes). */
  note: string;
  /**
   * Vidya's feedback to the student: what they got right, what to correct or
   * add, ending with the understanding the lecture needs.
   */
  feedback: string;
}

/**
 * The check on the prerequisites, before the lesson: the student's answers,
 * then how each was judged. Kept with the plan after the lesson begins: what
 * the student knew going in is worth knowing later.
 */
export interface LessonCheck {
  answers: readonly string[];
  /** Null until the answers are handed in; then one per question, null until it is judged. */
  results: readonly (PrerequisiteResult | null)[] | null;
  /** True once the student has been through the review (or there was nothing to check). */
  done: boolean;
}

/** The fields a plan is made of; see LessonPlan. */
interface PlanFields {
  id: Id;
  destination: string;
  assumes: string;
  orderNote: string;
  story: string;
  steps: readonly LessonStep[];
  skipped: readonly SkippedPage[];
  builds: readonly LessonBuild[];
  prerequisites: readonly LessonPrerequisite[];
  check: LessonCheck;
  position: number;
  modelId: string | null;
  createdAt: Date;
}

/**
 * The red thread of a "Teach me the lesson" session, worked out once from
 * every page of every source before the lesson, and kept as the lesson's
 * anchor. Before the first slide, the student is checked on what the lecture
 * builds on (its prerequisites); then they go through the route slide by
 * slide, reading each one first and asking for an explanation when they need
 * it. Stored under the session's id (one plan per session).
 */
export class LessonPlan implements Identifiable {
  /** The study session's id. */
  readonly id: Id;
  /** Where the lesson is going: what the student should understand by the end. */
  readonly destination: string;
  /** What the material assumes the student already knows. */
  readonly assumes: string;
  /** Whether the slides' order is kept or changed, and why. */
  readonly orderNote: string;
  /** The whole story in a few sentences, from the first idea to the last. */
  readonly story: string;
  readonly steps: readonly LessonStep[];
  readonly skipped: readonly SkippedPage[];
  /** The builds among the slides, and how each is taught. */
  readonly builds: readonly LessonBuild[];
  /** What the lecture builds on, checked before the lesson. */
  readonly prerequisites: readonly LessonPrerequisite[];
  readonly check: LessonCheck;
  /**
   * The step the student is on (0-based); -1 before the lesson begins. It
   * moves on with "Next step", and back when the tutor goes back to an
   * earlier slide.
   */
  readonly position: number;
  /** The model that worked out the plan. */
  readonly modelId: string | null;
  readonly createdAt: Date;

  private constructor(f: PlanFields) {
    this.id = f.id;
    this.destination = f.destination;
    this.assumes = f.assumes;
    this.orderNote = f.orderNote;
    this.story = f.story;
    this.steps = f.steps;
    this.skipped = f.skipped;
    this.builds = f.builds;
    this.prerequisites = f.prerequisites;
    this.check = f.check;
    this.position = f.position;
    this.modelId = f.modelId;
    this.createdAt = f.createdAt;
  }

  static create(p: {
    sessionId: Id;
    destination: string;
    assumes: string;
    orderNote: string;
    story: string;
    steps: readonly LessonStep[];
    skipped?: readonly SkippedPage[];
    builds?: readonly LessonBuild[];
    prerequisites?: readonly LessonPrerequisite[];
    modelId?: string | null;
  }): LessonPlan {
    if (p.steps.length === 0) throw new Error("A lesson plan needs at least one step.");
    const prerequisites = p.prerequisites ?? [];
    return new LessonPlan({
      id: p.sessionId,
      destination: p.destination,
      assumes: p.assumes,
      orderNote: p.orderNote,
      story: p.story,
      steps: p.steps,
      skipped: p.skipped ?? [],
      builds: p.builds ?? [],
      prerequisites,
      check: { answers: prerequisites.map(() => ""), results: null, done: prerequisites.length === 0 },
      position: -1,
      modelId: p.modelId ?? null,
      createdAt: new Date(),
    });
  }

  static restore(s: LessonPlanSnapshot): LessonPlan {
    return new LessonPlan({
      ...s,
      // Plans made before builds, prerequisites and the check were tracked have none.
      builds: s.builds ?? [],
      prerequisites: s.prerequisites ?? [],
      check: s.check ?? { answers: [], results: null, done: true },
      createdAt: new Date(s.createdAt),
    });
  }

  /** True once the lesson has begun (after the check). */
  get started(): boolean {
    return this.position >= 0;
  }

  /** The step the student is on, or null before the lesson begins. */
  get current(): LessonStep | null {
    return this.steps[this.position] ?? null;
  }

  /** True on the last step. */
  get atLastStep(): boolean {
    return this.position >= this.steps.length - 1;
  }

  /** The build step `index` (0-based) teaches a slide of, if any. */
  buildOf(index: number): LessonBuild | null {
    const step = this.steps[index];
    if (!step) return null;
    const n = step.location.number;
    return this.builds.find((b) => b.sourceId === step.sourceId && n >= b.first && n <= b.last) ?? null;
  }

  /** A copy at step `index` (0-based), kept within the plan. */
  at(index: number): LessonPlan {
    const position = Math.max(-1, Math.min(index, this.steps.length - 1));
    return position === this.position ? this : this.with({ position });
  }

  /** A copy with the student's answers to the prerequisite questions so far. */
  withAnswers(answers: readonly string[]): LessonPlan {
    return this.with({ check: { ...this.check, answers: [...answers] } });
  }

  /** A copy with the answers handed in, to be judged. */
  submitted(answers: readonly string[]): LessonPlan {
    if (this.check.results) return this;
    return this.with({ check: { ...this.check, answers: [...answers], results: this.prerequisites.map(() => null) } });
  }

  /** A copy with answer `index` judged. */
  withResult(index: number, result: PrerequisiteResult): LessonPlan {
    const results = this.check.results ?? this.prerequisites.map(() => null);
    return this.with({ check: { ...this.check, results: results.map((r, i) => (i === index ? result : r)) } });
  }

  /** A copy with the check finished: the lesson can begin. */
  checked(): LessonPlan {
    return this.with({ check: { ...this.check, done: true } });
  }

  private with(patch: Partial<PlanFields>): LessonPlan {
    return new LessonPlan({ ...this.fields(), ...patch });
  }

  private fields(): PlanFields {
    return {
      id: this.id,
      destination: this.destination,
      assumes: this.assumes,
      orderNote: this.orderNote,
      story: this.story,
      steps: this.steps,
      skipped: this.skipped,
      builds: this.builds,
      prerequisites: this.prerequisites,
      check: this.check,
      position: this.position,
      modelId: this.modelId,
      createdAt: this.createdAt,
    };
  }
}

export interface LessonPlanSnapshot {
  id: Id;
  destination: string;
  assumes: string;
  orderNote: string;
  story: string;
  steps: LessonStep[];
  skipped: SkippedPage[];
  builds?: LessonBuild[];
  prerequisites?: LessonPrerequisite[];
  check?: { answers: string[]; results: (PrerequisiteResult | null)[] | null; done: boolean };
  position: number;
  modelId: string | null;
  createdAt: string;
}

export class LessonPlanCodec implements Codec<LessonPlan, LessonPlanSnapshot> {
  encode(p: LessonPlan): LessonPlanSnapshot {
    return {
      id: p.id,
      destination: p.destination,
      assumes: p.assumes,
      orderNote: p.orderNote,
      story: p.story,
      steps: p.steps.map((step) => ({
        ...step,
        location: { ...step.location },
        ...(step.conceptIds ? { conceptIds: [...step.conceptIds] } : {}),
      })),
      skipped: p.skipped.map((page) => ({ ...page, location: { ...page.location } })),
      builds: p.builds.map((build) => ({ ...build })),
      prerequisites: p.prerequisites.map((item) => ({
        ...item,
        taughtIn: item.taughtIn && { sourceId: item.taughtIn.sourceId, location: { ...item.taughtIn.location } },
      })),
      check: {
        answers: [...p.check.answers],
        results: p.check.results && p.check.results.map((r) => r && { ...r }),
        done: p.check.done,
      },
      position: p.position,
      modelId: p.modelId,
      createdAt: p.createdAt.toISOString(),
    };
  }

  decode(s: LessonPlanSnapshot): LessonPlan {
    return LessonPlan.restore(s);
  }
}
