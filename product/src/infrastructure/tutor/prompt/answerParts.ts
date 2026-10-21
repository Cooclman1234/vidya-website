import type { TutorStreamEvent } from "../wire";

/**
 * The model starts each part of an answer with a marker naming the page it is
 * about, on its own line: [[S1/4]] is page 4 of source S1 (prompts/tutor.md
 * tells it how). This turns the streamed text into `part` events at each
 * marker and `text` events between them, so the browser never sees a marker.
 * In a lesson, [[STEP 3]] starts step 3 of the plan and becomes a `step` event.
 * Markers can arrive split across chunks; text that might be the start of
 * one is held back until it is clear.
 */

const MARKER = /^\[\[\s*(?:(S\d+)\s*\/\s*(\d+)|STEP\s*(\d+))\s*\]\]$/i;
/** Longer than any real marker; an unclosed "[[" past this is just text. */
const MAX_MARKER = 24;

export interface MarkerSource {
  sourceId: string;
  /** How many pages it has; markers past the end are dropped. */
  count: number;
}

export class AnswerParts {
  private pending = "";
  /** Right after a marker, the line break that ends it is dropped too. */
  private afterMarker = false;

  constructor(
    private readonly sources: ReadonlyMap<string, MarkerSource>,
    /** How many steps the lesson's plan has; 0 outside a lesson, where step markers are dropped. */
    private readonly steps = 0,
  ) {}

  push(text: string): TutorStreamEvent[] {
    this.pending += text;
    const events: TutorStreamEvent[] = [];
    for (;;) {
      this.skipLineAfterMarker();
      if (this.afterMarker) break; // still waiting to see how the marker's line ends
      const open = this.pending.indexOf("[[");
      if (open < 0) {
        // Keep a lone trailing "[", which may be the start of a marker.
        const keep = this.pending.endsWith("[") ? 1 : 0;
        this.emitText(this.pending.length - keep, events);
        break;
      }
      this.emitText(open, events);
      const close = this.pending.indexOf("]]");
      if (close < 0) {
        if (this.pending.length <= MAX_MARKER) break; // wait for the rest
        this.emitText(2, events); // "[[" that never closed: plain text
        continue;
      }
      const candidate = this.pending.slice(0, close + 2);
      const match = MARKER.exec(candidate);
      if (!match) {
        this.emitText(2, events);
        continue;
      }
      this.pending = this.pending.slice(close + 2);
      this.afterMarker = true;
      if (match[3]) {
        const step = Number(match[3]);
        if (step >= 1 && step <= this.steps) events.push({ type: "step", number: step });
        continue;
      }
      const source = this.sources.get(match[1].toUpperCase());
      const number = Number(match[2]);
      // A marker for a page that doesn't exist is dropped, not shown.
      if (source && number >= 1 && number <= source.count) {
        events.push({ type: "part", sourceId: source.sourceId, number });
      }
    }
    return events;
  }

  /** What is still held back once the answer is complete. */
  flush(): TutorStreamEvent[] {
    const text = this.afterMarker ? this.pending.trimStart() : this.pending;
    this.pending = "";
    return text ? [{ type: "text", text }] : [];
  }

  private emitText(length: number, events: TutorStreamEvent[]) {
    if (length <= 0) return;
    events.push({ type: "text", text: this.pending.slice(0, length) });
    this.pending = this.pending.slice(length);
    this.afterMarker = false;
  }

  /** Drops the line break that ends a marker's line; settled once the next character is in. */
  private skipLineAfterMarker() {
    if (!this.afterMarker) return;
    const spaces = /^[ \t]*/.exec(this.pending)![0].length;
    if (spaces === this.pending.length) return; // wait for more
    const lineEnd = /^\r?\n/.exec(this.pending.slice(spaces));
    if (lineEnd) this.pending = this.pending.slice(spaces + lineEnd[0].length);
    this.afterMarker = false;
  }
}
