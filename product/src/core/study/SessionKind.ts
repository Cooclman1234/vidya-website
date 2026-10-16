import { Registry } from "../shared/Registry";
import type { Source } from "../source/Source";
import type { StudySession } from "./StudySession";

/**
 * How a session is run. The mode decides who leads and how the chat opens;
 * the chat and the tutor ask the mode rather than branching on its id. What
 * the tutor is told about a mode lives in prompts/modes/<id>.md.
 */
export interface SessionMode {
  readonly id: string;
  readonly label: string;
  /** For chips and the status bar, e.g. "Teach me". */
  readonly shortLabel: string;
  /** One line under the option in the start-session dialog. */
  readonly summary: string;
  /** True when the tutor drives the session; false when the learner does. */
  readonly tutorLeads: boolean;
  /** The first message in a new session's main chat. */
  openingMessage(session: StudySession, sources: readonly Source[]): string;
}

/**
 * What a session is for — a lesson (a lecture) or a tutorial — and the modes
 * it can be run in. When a kind has one mode, the start-session dialog skips
 * asking for it.
 *
 * To add a kind (say, "exam revision"): implement this and register it below.
 */
export interface SessionKind {
  readonly id: string;
  /** e.g. "Lesson". Also names the session's main chat ("Lesson chat"). */
  readonly label: string;
  /** One line under the option in the start-session dialog. */
  readonly summary: string;
  /** Shown in the title field, e.g. "Lecture 4 — Eigenvalues". */
  readonly titleExample: string;
  readonly modes: Registry<SessionMode>;
}

function listTitles(sources: readonly Source[]): string {
  const titles = sources.map((s) => `“${s.title}”`);
  if (titles.length <= 1) return titles.join("");
  return `${titles.slice(0, -1).join(", ")} and ${titles[titles.length - 1]}`;
}

const sourceCount = (n: number) => `${n} ${n === 1 ? "source" : "sources"}`;

// --- lesson -----------------------------------------------------------------

export const SelfStudyMode: SessionMode = {
  id: "self-study",
  label: "Study it myself",
  shortLabel: "Self-study",
  summary: "Work through the lecture material on your own. Ask when you get stuck.",
  tutorLeads: false,
  openingMessage: (session, sources) =>
    `You are studying “${session.title}” on your own with ${sourceCount(
      sources.length,
    )}. Read them on the left. When something doesn’t make sense, ask here — I will answer from these sources only.`,
};

export const TeachMode: SessionMode = {
  id: "teach",
  label: "Teach me the lesson",
  shortLabel: "Teach me",
  summary: "Vidya teaches you the lesson from its sources, as one connected story from the ground up.",
  tutorLeads: true,
  openingMessage: (session, sources) =>
    `I will teach you “${session.title}” from ${listTitles(
      sources,
    )}, as one connected story: starting from what the material assumes you already know, and showing how each part leads to the next. Ask me to slow down, go deeper, or skip ahead at any point.`,
};

/** Mode ids that were renamed, so sessions stored under the old id still open. */
export const RENAMED_MODES: Readonly<Record<string, string>> = { recap: TeachMode.id };

export const LessonKind: SessionKind = {
  id: "lesson",
  label: "Lesson",
  summary: "A lecture. Study it yourself, or have Vidya teach it to you.",
  titleExample: "Lecture 4 — Eigenvalues",
  modes: new Registry<SessionMode>("lesson mode", [SelfStudyMode, TeachMode]),
};

// --- tutorial ---------------------------------------------------------------

export const TutorialMode: SessionMode = {
  id: "tutorial",
  label: "Work through the tutorial",
  shortLabel: "Tutorial",
  summary: "Attempt the questions yourself; Vidya gives hints before answers.",
  tutorLeads: false,
  openingMessage: (session, sources) =>
    `This is the tutorial “${session.title}”, with ${sourceCount(
      sources.length,
    )}. Work through the questions on the left. When you are stuck, tell me which question and what you have tried — I will give you a hint before I give you an answer.`,
};

export const TutorialKind: SessionKind = {
  id: "tutorial",
  label: "Tutorial",
  summary: "A problem sheet or tutorial class. Work the questions with Vidya beside you.",
  titleExample: "Tutorial 3 — Problem sheet",
  modes: new Registry<SessionMode>("tutorial mode", [TutorialMode]),
};

export const sessionKinds = new Registry<SessionKind>("session kind", [LessonKind, TutorialKind]);
