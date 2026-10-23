import { ValidationError, createId, type Id } from "@/core/shared/types";
import { FileSource, LinkSource, NoteSource, type Source } from "@/core/source/Source";
import { readingKey, type BlobStore, type SourceRepository } from "./ports";

export const MAX_FILE_BYTES = 50 * 1024 * 1024;

/** Adding, reading and removing a folder's sources. */
export class SourceService {
  constructor(
    private readonly sources: SourceRepository,
    private readonly blobs: BlobStore,
  ) {}

  inFolder(folderId: Id): Promise<Source[]> {
    return this.sources.inFolder(folderId);
  }

  countIn(folderId: Id): Promise<number> {
    return this.sources.countInFolder(folderId);
  }

  /** The given sources, in the order asked for, skipping any that are gone. */
  async many(ids: readonly Id[]): Promise<Source[]> {
    const found = await this.sources.many(ids);
    const byId = new Map(found.map((s) => [s.id, s]));
    return ids.map((id) => byId.get(id)).filter((s): s is Source => Boolean(s));
  }

  /**
   * Stores each file's bytes, then its record. Files over the limit are
   * skipped and reported rather than failing the whole batch.
   */
  async addFiles(folderId: Id, files: readonly File[]): Promise<{ added: number; rejected: string[] }> {
    const rejected: string[] = [];
    const added: Source[] = [];

    for (const file of files) {
      if (file.size > MAX_FILE_BYTES) {
        rejected.push(file.name);
        continue;
      }
      const source = new FileSource(
        { id: createId("src"), folderId, title: stripExtension(file.name), addedAt: new Date() },
        { fileName: file.name, mimeType: file.type, size: file.size },
      );
      await this.blobs.put(source.id, file);
      added.push(source);
    }

    await this.sources.saveMany(added);
    return { added: added.length, rejected };
  }

  async addLink(folderId: Id, input: { url: string; title?: string }): Promise<Source> {
    const url = normaliseUrl(input.url);
    const source = new LinkSource(
      { id: createId("src"), folderId, title: input.title?.trim() || new URL(url).host, addedAt: new Date() },
      url,
    );
    await this.sources.save(source);
    return source;
  }

  async addNote(folderId: Id, input: { title: string; body: string }): Promise<Source> {
    if (!input.body.trim()) throw new ValidationError("The note is empty.");
    const source = new NoteSource(
      { id: createId("src"), folderId, title: input.title, addedAt: new Date() },
      input.body.trim(),
    );
    await this.sources.save(source);
    return source;
  }

  /** The stored bytes of a file source. */
  readFile(sourceId: Id): Promise<Blob | undefined> {
    return this.blobs.get(sourceId);
  }

  /** Removes a source; the repository takes it out of any session that used it. */
  async remove(sourceId: Id): Promise<void> {
    await this.sources.remove(sourceId);
    await this.removeFiles([sourceId]);
  }

  /**
   * Removes the stored files of every source in a folder that is being
   * removed. The sources' records go with the folder.
   */
  async removeFilesIn(folderId: Id): Promise<void> {
    await this.removeFiles((await this.sources.inFolder(folderId)).map((s) => s.id));
  }

  /** A file and its reading. Files of links and notes don't exist; removing them does nothing. */
  private async removeFiles(sourceIds: readonly Id[]): Promise<void> {
    await Promise.all(sourceIds.flatMap((id) => [this.blobs.remove(id), this.blobs.remove(readingKey(id))]));
  }
}

function stripExtension(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(0, dot) : name;
}

function normaliseUrl(raw: string): string {
  const text = raw.trim();
  if (!text) throw new ValidationError("Paste a link first.");
  const withScheme = /^[a-z]+:\/\//i.test(text) ? text : `https://${text}`;
  try {
    const url = new URL(withScheme);
    if (!["http:", "https:"].includes(url.protocol) || !url.host.includes(".")) throw new Error();
    return url.toString();
  } catch {
    throw new ValidationError("That doesn’t look like a web address.");
  }
}
