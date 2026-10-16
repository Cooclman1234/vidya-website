import { requireText, type Id, type Identifiable } from "../shared/types";

export const SOURCE_TITLE_MAX = 160;

/** The fields every source has, whatever it is. */
export interface SourceBase {
  id: Id;
  folderId: Id;
  title: string;
  addedAt: Date;
}

/**
 * Something to learn from: a file, a link, a note. Sources belong to a folder;
 * sessions pick from them.
 *
 * Subclasses only add what is particular to them. Anything that treats sources
 * generically (lists, pickers, the workstation explorer) works through this
 * base class, so a new source type needs no changes there — only a subclass,
 * a codec (./sourceTypes) and a presenter in the UI (ui/features/sources).
 */
export abstract class Source implements Identifiable {
  readonly id: Id;
  readonly folderId: Id;
  readonly title: string;
  readonly addedAt: Date;

  protected constructor(base: SourceBase) {
    this.id = base.id;
    this.folderId = base.folderId;
    this.title = requireText(base.title, "Title", SOURCE_TITLE_MAX);
    this.addedAt = base.addedAt;
  }

  /** Matches a registered SourceType id. */
  abstract readonly type: string;

  /** A short line describing the source, e.g. "PDF · 2.4 MB". */
  abstract get detail(): string;
}

// --- file -------------------------------------------------------------------

export interface FileProps {
  fileName: string;
  mimeType: string;
  size: number;
}

/** An uploaded file. The bytes live in a BlobStore under the source's id. */
export class FileSource extends Source {
  readonly type = "file";
  readonly fileName: string;
  readonly mimeType: string;
  readonly size: number;

  constructor(base: SourceBase, file: FileProps) {
    super(base);
    this.fileName = file.fileName;
    this.mimeType = file.mimeType;
    this.size = file.size;
  }

  /** Short, uppercase format name from the extension or mime type. */
  get format(): string {
    const ext = this.fileName.includes(".") ? this.fileName.split(".").pop() : "";
    if (ext) return ext.toUpperCase().slice(0, 5);
    const sub = this.mimeType.split("/")[1];
    return sub ? sub.toUpperCase().slice(0, 5) : "FILE";
  }

  get detail(): string {
    return `${this.format} · ${formatBytes(this.size)}`;
  }
}

// --- link -------------------------------------------------------------------

export class LinkSource extends Source {
  readonly type = "link";
  readonly url: string;

  constructor(base: SourceBase, url: string) {
    super(base);
    this.url = url;
  }

  get host(): string {
    try {
      return new URL(this.url).host.replace(/^www\./, "");
    } catch {
      return this.url;
    }
  }

  get detail(): string {
    return this.host;
  }
}

// --- note -------------------------------------------------------------------

export class NoteSource extends Source {
  readonly type = "note";
  readonly body: string;

  constructor(base: SourceBase, body: string) {
    super(base);
    this.body = body;
  }

  get wordCount(): number {
    const words = this.body.trim().split(/\s+/).filter(Boolean);
    return words.length;
  }

  get detail(): string {
    const n = this.wordCount;
    return `Note · ${n} ${n === 1 ? "word" : "words"}`;
  }
}

// --- helpers ----------------------------------------------------------------

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${value < 10 ? value.toFixed(1) : Math.round(value)} ${units[unit]}`;
}
