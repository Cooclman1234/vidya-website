import { readingKey, type BlobStore } from "@/application/ports";
import type { Id } from "@/core/shared/types";
import { FileSource, LinkSource, NoteSource, type Source } from "@/core/source/Source";
import type { PageLayout } from "@/lib/page-viewer/layout";
import { loaderFor } from "@/lib/page-viewer/loaders";
import type { DocumentLoader, PagedDocument, PageUnit } from "@/lib/page-viewer/types";
import { IMAGES_ENDPOINT, type ImagesResponse, type WireImage, type WireSource } from "./wire";

/** About 100k tokens: more than a long lecture, less than a textbook. */
const MAX_CHARS_PER_SOURCE = 400_000;

/**
 * Pictures of pages: only for pages that need one (see page-viewer/layout.ts),
 * at most this many per source, each at most this many pixels on its long
 * side. A 1280×720 slide is about 1,200 tokens; prompt caching makes them cheap
 * after the first question. Under 2000 px, as the API requires once a request
 * has more than 20 images.
 */
const MAX_PICTURES_PER_SOURCE = 150;
const IMAGE_EDGE = 1280;

/** Pictures are uploaded in batches of this many, to keep each upload request small. */
const UPLOAD_BATCH = 20;

/** Uploaded pictures expire after 7 days (see the images route); upload again before then. */
const KEEP_MS = 6 * 24 * 60 * 60 * 1000;

/** Bump when what is worked out from a file changes, so saved readings are worked out again. */
const READING_VERSION = 4;

const TEXT_TYPES = /^(text\/|application\/(json|xml|x-yaml|javascript))/;
const TEXT_EXTENSIONS = /\.(md|txt|csv|json|ya?ml|tex|py|js|ts|java|c|cpp|rs|go|html|css)$/i;

/**
 * What the tutor got from a PDF or deck, saved next to the file (as JSON) so
 * the file is only read once: each page's text, whether it needs a picture,
 * and the uploaded picture's id.
 */
interface Reading {
  version: number;
  unit: PageUnit;
  pages: string[];
  truncated?: string;
  layouts: PageLayout[];
  fileIds: (string | null)[];
  /** When the oldest of `fileIds` was uploaded (ms); 0 when none are. */
  uploadedAt: number;
}

/**
 * Reads what the tutor gets to see of each source: every page of a PDF or
 * deck as its text, plus a picture where the text alone doesn't carry the
 * page; the text of a text file or note; the address of a link. Files don't
 * change once added, so each file is read (and its pictures uploaded) once,
 * saved, and kept, which also keeps the request the same turn after turn
 * (good for prompt caching).
 */
export class SourceTextReader {
  private readonly read = new Map<Id, { at: number; source: Promise<WireSource> }>();
  private readonly texts = new Map<Id, Promise<WireSource>>();

  constructor(
    private readonly blobs: BlobStore,
    private readonly imagesEndpoint = IMAGES_ENDPOINT,
  ) {}

  textOf(source: Source): Promise<WireSource> {
    const kept = this.read.get(source.id);
    if (kept && Date.now() - kept.at < KEEP_MS) return kept.source;
    const read = this.load(source);
    read.catch(() => this.read.delete(source.id));
    this.read.set(source.id, { at: Date.now(), source: read });
    return read;
  }

  /**
   * A source's text only, page by page: for material the tutor reads but
   * doesn't show, such as earlier lectures in the course folder. Nothing is
   * drawn or uploaded; a file's saved reading is used when there is one.
   */
  textOnly(source: Source): Promise<WireSource> {
    let read = this.texts.get(source.id);
    if (!read) {
      read = this.loadText(source);
      read.catch(() => this.texts.delete(source.id));
      this.texts.set(source.id, read);
    }
    return read;
  }

  private async loadText(source: Source): Promise<WireSource> {
    const loader = source instanceof FileSource ? loaderFor(source) : null;
    if (!loader) return this.load(source);
    const base: WireSource = { id: source.id, title: source.title, detail: source.detail };
    const saved = await this.saved(source.id);
    if (saved) return { ...base, unit: saved.unit, pages: saved.pages, ...(saved.truncated ? { truncated: saved.truncated } : {}) };
    const blob = await this.blobs.get(source.id);
    if (!blob) return { ...base, text: "(The file isn't stored in this browser.)" };
    const doc = await loader.load(blob);
    try {
      const { pages, truncated } = await readText(doc);
      return { ...base, unit: doc.unit, pages, ...(truncated ? { truncated } : {}) };
    } finally {
      doc.destroy();
    }
  }

  private async load(source: Source): Promise<WireSource> {
    const base: WireSource = { id: source.id, title: source.title, detail: source.detail };

    if (source instanceof NoteSource) return { ...base, text: source.body };
    if (source instanceof LinkSource) return { ...base, text: `A link to ${source.url}. You can't open it.` };
    if (!(source instanceof FileSource)) return base;

    const blob = await this.blobs.get(source.id);
    if (!blob) return { ...base, text: "(The file isn't stored in this browser.)" };

    const loader = loaderFor(source);
    if (loader) return { ...base, ...(await this.paged(source.id, blob, loader)) };

    if (TEXT_TYPES.test(source.mimeType) || TEXT_EXTENSIONS.test(source.fileName)) {
      const text = await blob.text();
      return text.length > MAX_CHARS_PER_SOURCE
        ? { ...base, text: text.slice(0, MAX_CHARS_PER_SOURCE), truncated: "the end of the file was left out because it is too long" }
        : { ...base, text };
    }

    return base;
  }

  /** A PDF or deck: its saved reading, finished (pictures drawn and uploaded) where needed. */
  private async paged(id: Id, blob: Blob, loader: DocumentLoader): Promise<Partial<WireSource>> {
    let doc: PagedDocument | null = null;
    const open = async () => (doc ??= await loader.load(blob));
    try {
      const saved = await this.saved(id);
      const reading = saved ?? (await readPages(await open()));
      let changed = !saved;

      const { wanted, leftOut } = picturePages(reading);
      if (Date.now() - reading.uploadedAt >= KEEP_MS) {
        reading.fileIds = reading.fileIds.map(() => null);
        reading.uploadedAt = 0;
      }
      const inline = new Map<number, WireImage>();
      const missing = wanted.filter((page) => !reading.fileIds[page]);
      if (missing.length) {
        const opened = await open();
        const drawn: { page: number; jpeg: Blob }[] = [];
        for (const page of missing) {
          const jpeg = await opened.image(page, IMAGE_EDGE).catch(() => null);
          if (jpeg) drawn.push({ page, jpeg });
        }
        const ids = await this.upload(drawn.map((d) => d.jpeg));
        if (ids) {
          drawn.forEach((d, i) => (reading.fileIds[d.page] = ids[i]));
          reading.uploadedAt ||= Date.now();
          changed = true;
        } else {
          for (const d of drawn) inline.set(d.page, { data: await base64(d.jpeg) });
        }
      }
      if (changed) await this.save(id, reading);

      const images = reading.pages.map((_, page) => {
        const fileId = reading.fileIds[page];
        return fileId && wanted.includes(page) ? { fileId } : (inline.get(page) ?? null);
      });
      return {
        unit: reading.unit,
        pages: reading.pages,
        images,
        ...(reading.truncated ? { truncated: reading.truncated } : {}),
        ...(leftOut ? { picturesLeftOut: leftOut } : {}),
        ...buildsOf(reading.layouts),
      };
    } finally {
      (doc as PagedDocument | null)?.destroy();
    }
  }

  private async saved(id: Id): Promise<Reading | null> {
    try {
      const blob = await this.blobs.get(readingKey(id));
      const reading = blob ? (JSON.parse(await blob.text()) as Reading) : null;
      return reading?.version === READING_VERSION ? reading : null;
    } catch {
      return null;
    }
  }

  private async save(id: Id, reading: Reading): Promise<void> {
    const json = new Blob([JSON.stringify(reading)], { type: "application/json" });
    await this.blobs.put(readingKey(id), json).catch(() => {});
  }

  /** Uploads the pictures for their file ids; null if the server can't take them (they then go inline). */
  private async upload(jpegs: readonly Blob[]): Promise<string[] | null> {
    const ids: string[] = [];
    try {
      for (let start = 0; start < jpegs.length; start += UPLOAD_BATCH) {
        const form = new FormData();
        for (const jpeg of jpegs.slice(start, start + UPLOAD_BATCH)) form.append("page", jpeg, "page.jpg");
        const response = await fetch(this.imagesEndpoint, { method: "POST", body: form });
        if (!response.ok) throw new Error(`Upload failed: ${response.status}`);
        ids.push(...((await response.json()) as ImagesResponse).ids);
      }
      return ids;
    } catch {
      return null;
    }
  }
}

/** Every page's text, up to the length limit. */
async function readText(doc: PagedDocument): Promise<{ pages: string[]; truncated?: string }> {
  const pages: string[] = [];
  let total = 0;
  for (let i = 0; i < doc.pageCount; i++) {
    const text = await doc.text(i);
    if (total + text.length > MAX_CHARS_PER_SOURCE) {
      return { pages, truncated: `${doc.unit}s ${i + 1} to ${doc.pageCount} were left out because the file is too long` };
    }
    total += text.length;
    pages.push(text);
  }
  return { pages };
}

/** Every page's text and layout, up to the length limit. */
async function readPages(doc: PagedDocument): Promise<Reading> {
  const { pages, truncated } = await readText(doc);
  // A page whose layout can't be worked out is shown as a picture, to be safe.
  const layouts = await doc.layouts().catch(() => null);
  return {
    version: READING_VERSION,
    unit: doc.unit,
    pages,
    ...(truncated ? { truncated } : {}),
    layouts: pages.map((_, i) => layouts?.[i] ?? { picture: true, reasons: ["layout unknown"], continues: false }),
    fileIds: pages.map(() => null),
    uploadedAt: 0,
  };
}

/**
 * The pages that get a picture: those that need one. Past the limit, the
 * ones with the least text: their text stands in for them worst.
 */
function picturePages(reading: Reading): { wanted: number[]; leftOut: number } {
  const needing = reading.layouts.flatMap((layout, page) => (layout.picture ? [page] : []));
  const wanted = needing
    .map((page) => ({ page, length: reading.pages[page].trim().length }))
    .sort((a, b) => a.length - b.length || a.page - b.page)
    .slice(0, MAX_PICTURES_PER_SOURCE)
    .map(({ page }) => page)
    .sort((a, b) => a - b);
  return { wanted, leftOut: needing.length - wanted.length };
}

/** Runs of pages that build on each other, 1-based, for the prompt. */
function buildsOf(layouts: readonly PageLayout[]): Pick<WireSource, "builds"> {
  const builds: [number, number][] = [];
  layouts.forEach((layout, i) => {
    if (!layout.continues || i === 0) return;
    const last = builds[builds.length - 1];
    if (last && last[1] === i) last[1] = i + 1;
    else builds.push([i, i + 1]);
  });
  return builds.length ? { builds } : {};
}

async function base64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}
