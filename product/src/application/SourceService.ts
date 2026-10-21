import { ValidationError, createId, type Id } from "@/core/shared/types";
import { FileSource, LinkSource, NoteSource, type Source } from "@/core/source/Source";
import { readingKey, type BlobStore, type SourceRepository, type StudySessionRepository } from "./ports";

export const MAX_FILE_BYTES = 50 * 1024 * 1024;

/** Adding, reading and removing a folder's sources. */
export class SourceService {
  constructor(
    private readonly sources: SourceRepository,
    private readonly sessions: StudySessionRepository,
    private readonly blobs: BlobStore,
  ) {}

  inFolder(folderId: Id): Promise<Source[]> {
    return this.sources.inFolder(folderId);
  }

  async countIn(folderId: Id): Promise<number> {
    return (await this.sources.inFolder(folderId)).length;
  }

  /** The given sources, in the order asked for, skipping any that are gone. */
  async many(ids: readonly Id[]): Promise<Source[]> {
    const wanted = new Set(ids);
    const found = await this.sources.where((s) => wanted.has(s.id));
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

  /** Removes a source and takes it out of any session that used it. */
  async remove(sourceId: Id): Promise<void> {
    const affected = await this.sessions.where((s) => s.sourceIds.includes(sourceId));
    await this.sessions.saveMany(affected.map((s) => s.withoutSource(sourceId)));
    await Promise.all([this.blobs.remove(sourceId), this.blobs.remove(readingKey(sourceId))]);
    await this.sources.remove(sourceId);
  }

  async removeAllIn(folderId: Id): Promise<void> {
    const doomed = await this.sources.inFolder(folderId);
    await Promise.all(doomed.flatMap((s) => [this.blobs.remove(s.id), this.blobs.remove(readingKey(s.id))]));
    await this.sources.removeWhere((s) => s.folderId === folderId);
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
