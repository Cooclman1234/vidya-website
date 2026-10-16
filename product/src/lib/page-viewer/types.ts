/**
 * The page viewer works on any document that can be split into pages: a PDF,
 * a slide deck. Each format implements `PagedDocument` through a
 * `DocumentLoader`; the viewer, the thumbnails and the chat context only ever
 * talk to this interface.
 *
 * Nothing in this folder knows about the rest of the app — no sources, no
 * sessions — so it can be lifted out as a package.
 */

/** What one page is called. A PDF of slides counts as "slide" too. */
export type PageUnit = "page" | "slide";

/** A page's natural size. Only the ratio matters; the unit is the format's own. */
export interface PageSize {
  width: number;
  height: number;
}

export interface PagedDocument {
  readonly unit: PageUnit;
  readonly pageCount: number;
  /** 0-based. */
  pageSize(index: number): PageSize;
  /**
   * Draws page `index` into `target`, `width` CSS pixels wide, replacing
   * whatever was there once it is ready. Stops early when `signal` aborts.
   */
  render(index: number, target: HTMLElement, width: number, signal: AbortSignal): Promise<void>;
  /** The page's text, in reading order — what a chat sees of it. */
  text(index: number): Promise<string>;
  /** Frees the parsed file, workers and object URLs. */
  destroy(): void;
}

/** What a loader gets to decide whether a file is one it reads. */
export interface FileDescriptor {
  mimeType: string;
  fileName: string;
}

export interface DocumentLoader {
  readonly id: string;
  accepts(file: FileDescriptor): boolean;
  load(blob: Blob): Promise<PagedDocument>;
}

export function unitLabel(unit: PageUnit, plural = false): string {
  const word = unit === "slide" ? "Slide" : "Page";
  return plural ? `${word}s` : word;
}

/** Thrown by `render` when its signal aborts, so callers can ignore it. */
export class RenderAborted extends Error {
  constructor() {
    super("Render aborted");
    this.name = "RenderAborted";
  }
}
