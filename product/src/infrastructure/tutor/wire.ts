/**
 * What the browser sends the tutor route, and what the route streams back.
 * Shared by both sides; plain data only, so it survives JSON.
 *
 * The browser sends the sources' text because the files live in the
 * browser (IndexedDB), not on the server.
 */

export interface WireSource {
  id: string;
  title: string;
  /** e.g. "PDF · 2.4 MB". */
  detail: string;
  /** For paged sources: what a page is called ("page", "slide"). */
  unit?: string;
  /** For paged sources: each page's text, in order. */
  pages?: string[];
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

export interface TutorPayload {
  /** A model id from GET /api/tutor; the default model when absent. */
  model?: string;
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
}

/** One line of the route's response stream (newline-delimited JSON). */
export type TutorStreamEvent =
  | { type: "text"; text: string }
  /** A new part of the answer starts, about this page (1-based). */
  | { type: "part"; sourceId: string; number: number }
  | { type: "done" }
  | { type: "error"; message: string };

/** GET /api/tutor: every model in the catalogue, the default first. */
export interface TutorModelsResponse {
  models: { id: string; label: string; description: string; available: boolean }[];
}

export const TUTOR_ENDPOINT = "/api/tutor";
