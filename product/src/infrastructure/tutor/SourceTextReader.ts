import type { BlobStore } from "@/application/ports";
import type { Id } from "@/core/shared/types";
import { FileSource, LinkSource, NoteSource, type Source } from "@/core/source/Source";
import { loaderFor } from "@/lib/page-viewer/loaders";
import type { WireSource } from "./wire";

/** About 100k tokens: more than a long lecture, less than a textbook. */
const MAX_CHARS_PER_SOURCE = 400_000;

const TEXT_TYPES = /^(text\/|application\/(json|xml|x-yaml|javascript))/;
const TEXT_EXTENSIONS = /\.(md|txt|csv|json|ya?ml|tex|py|js|ts|java|c|cpp|rs|go|html|css)$/i;

/**
 * Reads what the tutor gets to see of each source: every page of a PDF or
 * deck, the text of a text file or note, the address of a link. Files don't
 * change once added, so each source is read once and kept, which also keeps
 * the request the same turn after turn (good for prompt caching).
 */
export class SourceTextReader {
  private readonly read = new Map<Id, Promise<WireSource>>();

  constructor(private readonly blobs: BlobStore) {}

  textOf(source: Source): Promise<WireSource> {
    let text = this.read.get(source.id);
    if (!text) {
      text = this.load(source);
      text.catch(() => this.read.delete(source.id));
      this.read.set(source.id, text);
    }
    return text;
  }

  private async load(source: Source): Promise<WireSource> {
    const base: WireSource = { id: source.id, title: source.title, detail: source.detail };

    if (source instanceof NoteSource) return { ...base, text: source.body };
    if (source instanceof LinkSource) return { ...base, text: `A link to ${source.url}. You can't open it.` };
    if (!(source instanceof FileSource)) return base;

    const blob = await this.blobs.get(source.id);
    if (!blob) return { ...base, text: "(The file isn't stored in this browser.)" };

    const loader = loaderFor(source);
    if (loader) {
      const doc = await loader.load(blob);
      try {
        const pages: string[] = [];
        let total = 0;
        for (let i = 0; i < doc.pageCount; i++) {
          const text = await doc.text(i);
          if (total + text.length > MAX_CHARS_PER_SOURCE) {
            return {
              ...base,
              unit: doc.unit,
              pages,
              truncated: `${doc.unit}s ${i + 1} to ${doc.pageCount} were left out because the file is too long`,
            };
          }
          total += text.length;
          pages.push(text);
        }
        return { ...base, unit: doc.unit, pages };
      } finally {
        doc.destroy();
      }
    }

    if (TEXT_TYPES.test(source.mimeType) || TEXT_EXTENSIONS.test(source.fileName)) {
      const text = await blob.text();
      return text.length > MAX_CHARS_PER_SOURCE
        ? { ...base, text: text.slice(0, MAX_CHARS_PER_SOURCE), truncated: "the end of the file was left out because it is too long" }
        : { ...base, text };
    }

    return base;
  }
}
