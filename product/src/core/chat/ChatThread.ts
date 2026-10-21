import { Registry } from "../shared/Registry";
import type { Source } from "../source/Source";
import type { StudySession } from "../study/StudySession";

/**
 * One of the chats in a session's workstation. Every session opens with each
 * registered thread; each keeps its own history.
 *
 * To add a default chat: implement this and register it in `chatThreads`.
 * What the tutor is told about a chat lives in prompts/chats/<id>.md.
 */
export interface ChatThread {
  readonly id: string;
  /** The tab label, e.g. "Lesson chat". */
  label(session: StudySession): string;
  /** The composer's placeholder. */
  placeholder(session: StudySession): string;
  /** The first message, written when the session starts; null for none. */
  openingMessage(session: StudySession, sources: readonly Source[]): string | null;
}

/** The session itself: the lesson or tutorial, run in the session's mode. */
export const MainThread: ChatThread = {
  id: "main",
  label: (session) => `${session.kind.label} chat`,
  placeholder: (session) =>
    session.mode.tutorLeads ? "Ask about this slide, or anything before it…" : "Ask about the sources…",
  openingMessage: (session, sources) => session.mode.openingMessage(session, sources),
};

/** A side chat for extra notes, so asides don't break the main thread. */
export const NotesThread: ChatThread = {
  id: "notes",
  label: () => "Extra notes",
  placeholder: () => "Ask for notes, a summary, an example…",
  openingMessage: (session) =>
    `This is the extra notes chat for “${session.title}”. Ask for anything beside the main ${session.kind.label.toLowerCase()}: notes on a point, a summary, a definition, another example. It stays out of the ${session.kind.label.toLowerCase()} chat.`,
};

export const chatThreads = new Registry<ChatThread>("chat thread", [MainThread, NotesThread]);
