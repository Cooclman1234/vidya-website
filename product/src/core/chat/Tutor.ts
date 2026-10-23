import type {
  LessonBuild,
  LessonPlan,
  LessonPrerequisite,
  LessonStep,
  PrerequisiteResult,
  SkippedPage,
} from "../lesson/LessonPlan";
import type { Source } from "../source/Source";
import type { StudySession } from "../study/StudySession";
import type { ChatMessage } from "./ChatMessage";
import type { ChatThread } from "./ChatThread";
import type { FocusMark, SourceFocus, SourceLocation } from "./SourceFocus";

export interface TutorRequest {
  session: StudySession;
  /** Which chat is asking — the main session chat or a side one like extra notes. */
  thread: ChatThread;
  /** Only the sources the learner has in context right now. */
  sources: readonly Source[];
  /**
   * The source, page and page text the learner has open, when that source is
   * in context. "This slide" in a question means this one.
   */
  focus: SourceFocus | null;
  /** This thread's history. */
  history: readonly ChatMessage[];
  question: string;
  /** Which of the tutor's models should answer (a TutorModel id); its default when absent. */
  modelId?: string;
  /**
   * Pages the learner attached to this question to point at ("this one, and
   * this one"), with their sources. They may be from sources out of context.
   */
  attached: readonly { source: Source; location: SourceLocation }[];
  /**
   * In a lesson the tutor leads: the lesson's plan (its red thread) and what
   * this turn does with it. Absent in every other chat.
   */
  lesson?: { plan: LessonPlan; move: LessonMove };
}

/**
 * What a lesson turn does:
 * - "explain": the student read the current slide and asked for it to be
 *   explained;
 * - "reply": the student wrote something; answer it, on the current step or,
 *   when the gap is an earlier slide, by going back to it;
 * - "finish": the student is through the last step; close the lesson.
 */
export type LessonMove = "explain" | "reply" | "finish";

/** What the tutor needs to work out a lesson's plan: the session and every one of its sources, whole. */
export interface LessonPlanRequest {
  session: StudySession;
  sources: readonly Source[];
  /**
   * The rest of the course folder (earlier lectures and other material),
   * read for what this lecture builds on.
   */
  earlier: readonly Source[];
  modelId?: string;
}

/** One of the student's answers to a plan's prerequisite questions, to be judged. */
export interface PrerequisiteCheckRequest {
  session: StudySession;
  plan: LessonPlan;
  /** Which question (0-based). */
  index: number;
  /** The folder's sources the prerequisites point to. */
  earlier: readonly Source[];
  modelId?: string;
}

/** A plan as the tutor works it out, before it is stored. */
export interface LessonPlanDraft {
  destination: string;
  assumes: string;
  orderNote: string;
  story: string;
  steps: LessonStep[];
  skipped: SkippedPage[];
  builds: LessonBuild[];
  prerequisites: LessonPrerequisite[];
}

/**
 * One part of an answer. A tutor that explains across several pages answers
 * in parts, one per page, so the viewer can turn to each as it is explained.
 */
export interface TutorAnswerPart {
  text: string;
  /** The page this part is about, if any. */
  shows: FocusMark | null;
  /** In a lesson: set on the part that starts a step of the plan (0-based). */
  step?: number;
}

/**
 * The server's receipt for an answer: what it said, signed, so the answer can
 * be kept as an explanation later without trusting the browser's copy.
 */
export interface AnswerReceipt {
  receipt: string;
  issuedAt: number;
  /** The answer's text exactly as it was sent. */
  said: string;
  /** Shared explanations the tutor was given as examples. */
  offered: readonly string[];
  /** The model that answered. */
  modelId: string;
}

/** An answer: its parts, and its receipt when the tutor gives one. */
export interface TutorAnswer {
  parts: TutorAnswerPart[];
  receipt: AnswerReceipt | null;
}

/** One model the tutor can answer with, e.g. "Claude Opus 5.5". */
export interface TutorModel {
  id: string;
  label: string;
  /** One line on when to pick it. */
  description: string;
  /** False when it can't answer right now, e.g. its provider's API key isn't set. */
  available: boolean;
}

/**
 * Whatever answers the learner in the workstation. The app depends on this
 * interface only; which tutor answers is picked in the composition root
 * (ui/di/container.ts).
 */
export interface Tutor {
  /** Shown on the tutor's messages. */
  readonly name: string;
  /** Every model the tutor knows, the default first; see `available`. */
  models(): Promise<readonly TutorModel[]>;
  /**
   * The answer, in one or more parts. A tutor that streams calls `onUpdate`
   * with the parts so far as they arrive; the promise resolves with all of them.
   */
  respond(request: TutorRequest, onUpdate?: (soFar: readonly TutorAnswerPart[]) => void): Promise<TutorAnswer>;
  /**
   * Works out a lesson's red thread from every page of every source, before
   * the lesson starts. `onProgress` gets short notes on what it is thinking
   * about, for the learner to watch while it works.
   */
  plan(request: LessonPlanRequest, onProgress?: (note: string) => void): Promise<LessonPlanDraft>;
  /** Judges one of the student's answers to the plan's prerequisite questions, with feedback. */
  checkAnswer(request: PrerequisiteCheckRequest): Promise<PrerequisiteResult>;
}

/** A failure the learner should read as it is, e.g. "The tutor isn't set up yet". */
export class TutorError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TutorError";
  }
}
