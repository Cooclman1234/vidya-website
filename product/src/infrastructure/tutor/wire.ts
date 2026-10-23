/**
 * What the browser sends the tutor route, and what the route streams back.
 * Shared by both sides; plain data only, so it survives JSON.
 *
 * The browser sends the sources' text, and pictures of their pages, because
 * the browser is where the files are read (from Supabase Storage, with a
 * copy in IndexedDB) and where each page's text and picture are worked out.
 */

/**
 * A picture of a page: a JPEG uploaded once through POST /api/tutor/images
 * (`fileId`), or, when that isn't possible, the JPEG itself (base64).
 */
export type WireImage = { fileId: string } | { data: string };

export interface WireSource {
  id: string;
  title: string;
  /** e.g. "PDF · 2.4 MB". */
  detail: string;
  /** For paged sources: what a page is called ("page", "slide"). */
  unit?: string;
  /** For paged sources: each page's text, in order. */
  pages?: string[];
  /**
   * For paged sources: a picture of each page that needs one, in the same
   * order; null for a page that is plain text (see page-viewer/layout.ts).
   */
  images?: (WireImage | null)[];
  /** How many pages that need a picture were sent without one, to keep the request small. */
  picturesLeftOut?: number;
  /**
   * For paged sources: runs of pages that build up one slide step by step
   * (animation steps exported as pages), as [first, last], 1-based.
   */
  builds?: [number, number][];
  /** For sources without pages: their text, when it can be read. */
  text?: string;
  /** Set when part of the source was left out for length. */
  truncated?: string;
}

export interface WireFocus {
  sourceId: string;
  location?: { unit: string; number: number; count: number };
  text?: string;
}

export interface WireMessage {
  role: "tutor" | "learner";
  body: string;
  /** For a question: where the learner was when they asked, e.g. "Slide 4 of “Lecture 3”". */
  askedOn?: string;
  /** For a question: the pages they attached, e.g. "Slide 4 of “Lecture 3”, Slide 5 of “Lecture 3”". */
  pointedAt?: string;
  /** For a part of an answer: the page it showed. */
  shows?: { sourceId: string; number: number; label: string };
  /** In a lesson, for the part of an answer that started a step of the plan: that step (1-based). */
  step?: number;
}

/** A page the learner attached to their question, with its text. */
export interface WireAttachment {
  sourceId: string;
  title: string;
  unit: string;
  number: number;
  count: number;
  text: string;
}

export type { ConceptPath } from "@/core/learning/learning";
import type { ConceptPath } from "@/core/learning/learning";

/** A step of a lesson's plan; its slide is page `number` of source `sourceId`. */
export interface WireLessonStep {
  title: string;
  sourceId: string;
  number: number;
  purpose: string;
  connection: string;
  leadsTo: string;
  pointAt: string;
  /** Server only: the concepts the model says this step teaches, before they are placed in the tree. */
  concepts?: ConceptPath[];
  /** The concepts this step teaches, once placed in the shared concept tree. */
  conceptIds?: readonly string[];
}

/** A build among the slides: slides first to last of source `sourceId`, all about one aspect. */
export interface WireLessonBuild {
  sourceId: string;
  first: number;
  last: number;
  about: string;
  taught: "step by step" | "on its last slide";
}

/** Something the lecture builds on, and the question that checks it (see LessonPrerequisite). */
export interface WirePrerequisite {
  concept: string;
  neededFor: string;
  question: string;
  /** Where the earlier material in the folder teaches it: page `number` of source `sourceId`. */
  taughtIn: { sourceId: string; number: number } | null;
  taughtWhere: string;
  /** Server only: the concept's path, before it is placed in the tree. */
  conceptPath?: ConceptPath;
  /** The concept it was matched to in the shared concept tree. */
  conceptId?: string | null;
  /** Once the student has answered and the answer has been judged. */
  answer?: string;
  result?: { verdict: "understood" | "partly" | "missing"; note: string; feedback?: string };
}

/** A lesson's plan as it travels: from the plan route to the browser, and back with each lesson turn. */
export interface WireLessonPlan {
  destination: string;
  assumes: string;
  orderNote: string;
  story: string;
  steps: WireLessonStep[];
  skipped: { sourceId: string; number: number; reason: string }[];
  /** Absent in plans made before builds were tracked. */
  builds?: WireLessonBuild[];
  /** Absent in plans made before prerequisites were tracked. */
  prerequisites?: WirePrerequisite[];
}

/** Sent with a lesson turn: the plan, where the lesson is on it, and what this turn does. */
export interface WireLesson {
  plan: WireLessonPlan;
  /** The step the student is on (0-based). */
  position: number;
  move: "explain" | "reply" | "finish";
  /** For "explain": the steps (1-based) the student went through on their own since the last explanation. */
  readAlone?: number[];
}

export interface TutorPayload {
  /** A model id from GET /api/tutor; the default model when absent. */
  model?: string;
  /** The study session's id: for finding explanations that worked, and the answer's receipt. */
  sessionId: string;
  session: {
    title: string;
    /** e.g. "Lesson". */
    kind: string;
    /** e.g. "Teach me the lesson". */
    mode: string;
    modeSummary: string;
    /** Picks prompts/modes/<modeId>.md. */
    modeId: string;
  };
  /** Which chat is asking. The id picks prompts/chats/<id>.md. */
  thread: { id: string; label: string };
  /** Only the sources in context, in the session's order. */
  sources: WireSource[];
  focus: WireFocus | null;
  /** Pages the learner attached to point at; may be from sources out of context. */
  attached: WireAttachment[];
  history: WireMessage[];
  question: string;
  /** Only in a lesson the tutor leads. */
  lesson?: WireLesson;
}

/** POST /api/tutor/plan: work out a lesson's plan from every source, whole. */
export interface PlanPayload {
  model?: string;
  session: TutorPayload["session"];
  sources: WireSource[];
  /** The rest of the course folder, text only: what this lecture may build on. */
  earlier?: WireSource[];
}

/** POST /api/tutor/check: judge the student's answers to prerequisite questions (the app sends one at a time). */
export interface CheckPayload {
  model?: string;
  /** The study session's id: what the check shows is kept about the learner. */
  sessionId?: string;
  session: TutorPayload["session"];
  prerequisites: WirePrerequisite[];
  answers: string[];
  /** The earlier pages the prerequisites point to, with their text, for reference. */
  pages: { sourceId: string; title: string; number: number; text: string }[];
}

/** The check route's answer: one result per question, or what went wrong. */
export type CheckResponse =
  | { results: { verdict: "understood" | "partly" | "missing"; note: string; feedback: string }[] }
  | { message: string };

/** POST /api/tutor/images: multipart form, one `page` part (image/jpeg) per picture. */
export interface ImagesResponse {
  /** One file id per `page` part, in order. */
  ids: string[];
}

/** One line of the plan route's response stream. */
export type PlanStreamEvent =
  /** The tutor's thinking so far grew by this much, for the learner to watch. */
  | { type: "note"; text: string }
  | { type: "plan"; plan: WireLessonPlan }
  | { type: "error"; message: string };

/** One line of the route's response stream (newline-delimited JSON). */
export type TutorStreamEvent =
  | { type: "text"; text: string }
  /** A new part of the answer starts, about this page (1-based). */
  | { type: "part"; sourceId: string; number: number }
  /** In a lesson: a new part starts, teaching this step of the plan (1-based). */
  | { type: "step"; number: number }
  /**
   * After the answer: the server's receipt for what it said (every `text`
   * event, joined), handed back with the turn to /api/learning/turn.
   */
  | { type: "receipt"; receipt: string; issuedAt: number; offered: string[]; modelId: string }
  | { type: "done" }
  | { type: "error"; message: string };

/** GET /api/tutor: every model in the catalogue, the default first. */
export interface TutorModelsResponse {
  models: { id: string; label: string; description: string; available: boolean }[];
}

/** POST /api/learning/turn: a tutor's answer, reported after it was saved, to be kept as an explanation. */
export interface LearningTurnPayload {
  sessionId: string;
  threadId: string;
  sessionTitle: string;
  question: string;
  /** Every `text` event of the answer, joined, exactly as streamed. */
  said: string;
  modelId: string;
  offered: string[];
  issuedAt: number;
  receipt: string;
  messageIds: string[];
  questionMessageId: string | null;
  page: { label: string; text: string } | null;
  wentBack: boolean;
}

/** POST /api/learning/outcome: the learner went on, or said whether an explanation helped. */
export type LearningOutcomePayload =
  | { signal: "next-step"; sessionId: string }
  | { signal: "feedback"; messageId: string; helped: boolean };

export const TUTOR_ENDPOINT = "/api/tutor";
export const LEARNING_TURN_ENDPOINT = "/api/learning/turn";
export const LEARNING_OUTCOME_ENDPOINT = "/api/learning/outcome";
export const PLAN_ENDPOINT = "/api/tutor/plan";
export const IMAGES_ENDPOINT = "/api/tutor/images";
export const CHECK_ENDPOINT = "/api/tutor/check";
