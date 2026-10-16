import type { Id } from "../shared/types";

/** A page or slide of a source: "slide 4 of 30". */
export interface SourceLocation {
  /** What one page is called, e.g. "page" or "slide". */
  unit: string;
  /** 1-based. */
  number: number;
  count: number;
}

/**
 * What the learner has open in the workstation while they ask: the source,
 * the page or slide on screen (for sources that have pages), and that page's
 * text. The chats send it with every question, so the tutor can answer about
 * "this slide" without being told which one.
 */
export interface SourceFocus {
  sourceId: Id;
  location?: SourceLocation;
  /** The text on screen, when it could be read. */
  text?: string;
}

/** The part of a focus a chat message keeps: where the learner was, not the page text. */
export interface FocusMark {
  sourceId: Id;
  location?: SourceLocation;
}

export function describeLocation(location: SourceLocation): string {
  const unit = location.unit.charAt(0).toUpperCase() + location.unit.slice(1);
  return `${unit} ${location.number}`;
}
