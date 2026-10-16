import { Registry } from "../shared/Registry";
import type { Codec, Id } from "../shared/types";
import { FileSource, LinkSource, NoteSource, type Source, type SourceBase } from "./Source";

/** What every stored source has. `data` holds the type-specific fields. */
export interface SourceSnapshot {
  id: Id;
  folderId: Id;
  type: string;
  title: string;
  addedAt: string;
  data: Record<string, unknown>;
}

/**
 * Describes one kind of source and how to persist its own fields. The generic
 * SourceCodec below handles the shared fields and delegates the rest here.
 */
export interface SourceType<T extends Source = Source> {
  readonly id: string;
  readonly label: string;
  encodeData(source: T): Record<string, unknown>;
  decode(base: SourceBase, data: Record<string, unknown>): T;
}

export const FileSourceType: SourceType<FileSource> = {
  id: "file",
  label: "File",
  encodeData: (s) => ({ fileName: s.fileName, mimeType: s.mimeType, size: s.size }),
  decode: (base, d) =>
    new FileSource(base, {
      fileName: String(d.fileName ?? base.title),
      mimeType: String(d.mimeType ?? ""),
      size: Number(d.size ?? 0),
    }),
};

export const LinkSourceType: SourceType<LinkSource> = {
  id: "link",
  label: "Link",
  encodeData: (s) => ({ url: s.url }),
  decode: (base, d) => new LinkSource(base, String(d.url ?? "")),
};

export const NoteSourceType: SourceType<NoteSource> = {
  id: "note",
  label: "Note",
  encodeData: (s) => ({ body: s.body }),
  decode: (base, d) => new NoteSource(base, String(d.body ?? "")),
};

export const sourceTypes = new Registry<SourceType>("source type", [
  FileSourceType as SourceType,
  LinkSourceType as SourceType,
  NoteSourceType as SourceType,
]);

export class SourceCodec implements Codec<Source, SourceSnapshot> {
  constructor(private readonly types: Registry<SourceType>) {}

  encode(source: Source): SourceSnapshot {
    return {
      id: source.id,
      folderId: source.folderId,
      type: source.type,
      title: source.title,
      addedAt: source.addedAt.toISOString(),
      data: this.types.get(source.type).encodeData(source),
    };
  }

  decode(s: SourceSnapshot): Source {
    const base: SourceBase = {
      id: s.id,
      folderId: s.folderId,
      title: s.title,
      addedAt: new Date(s.addedAt),
    };
    return this.types.get(s.type).decode(base, s.data ?? {});
  }
}
