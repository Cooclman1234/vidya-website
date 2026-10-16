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
}

/**
 * One part of an answer. A tutor that explains across several pages answers
 * in parts, one per page, so the viewer can turn to each as it is explained.
 */
export interface TutorAnswerPart {
  text: string;
  /** The page this part is about, if any. */
  shows: FocusMark | null;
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
  respond(request: TutorRequest, onUpdate?: (soFar: readonly TutorAnswerPart[]) => void): Promise<TutorAnswerPart[]>;
}

/** A failure the learner should read as it is, e.g. "The tutor isn't set up yet". */
export class TutorError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TutorError";
  }
}
