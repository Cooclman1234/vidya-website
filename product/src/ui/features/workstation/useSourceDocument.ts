"use client";

import { useEffect, useState } from "react";
import type { SourceService } from "@/application/SourceService";
import type { Id } from "@/core/shared/types";
import { FileSource, type Source } from "@/core/source/Source";
import { loaderFor, type DocumentLoader, type PagedDocument } from "@/lib/page-viewer";
import { useApp } from "../../di/AppProvider";

/** The page-viewer loader for a source, or null when it has no pages. */
export function pagedLoaderFor(source: Source): DocumentLoader | null {
  return source instanceof FileSource ? loaderFor(source) : null;
}

/**
 * The session's opened documents, kept while the workstation is open so
 * switching back to a source doesn't parse it again.
 */
export class DocumentShelf {
  private readonly open = new Map<Id, Promise<PagedDocument | null>>();

  constructor(private readonly sources: SourceService) {}

  /** Null when the file's bytes aren't stored in this browser. */
  get(source: Source, loader: DocumentLoader): Promise<PagedDocument | null> {
    let doc = this.open.get(source.id);
    if (!doc) {
      doc = this.sources.readFile(source.id).then((blob) => (blob ? loader.load(blob) : null));
      doc.catch(() => this.open.delete(source.id));
      this.open.set(source.id, doc);
    }
    return doc;
  }

  close(): void {
    for (const doc of this.open.values()) {
      doc.then((d) => d?.destroy()).catch(() => {});
    }
    this.open.clear();
  }
}

export function useDocumentShelf(): DocumentShelf {
  const app = useApp();
  const [shelf] = useState(() => new DocumentShelf(app.sources));
  useEffect(() => () => shelf.close(), [shelf]);
  return shelf;
}

export type SourceDocument =
  | { status: "unpaged" }
  | { status: "loading" }
  | { status: "missing" }
  | { status: "error"; message: string }
  | { status: "ready"; document: PagedDocument };

/** Opens a source as a paged document, if it is one. */
export function useSourceDocument(shelf: DocumentShelf, source: Source | undefined): SourceDocument {
  const loader = source ? pagedLoaderFor(source) : null;
  const [state, setState] = useState<{ id: Id | null; doc: SourceDocument }>({
    id: null,
    doc: { status: "loading" },
  });

  useEffect(() => {
    if (!source || !loader) return;
    let cancelled = false;
    setState({ id: source.id, doc: { status: "loading" } });
    shelf.get(source, loader).then(
      (document) => {
        if (cancelled) return;
        setState({ id: source.id, doc: document ? { status: "ready", document } : { status: "missing" } });
      },
      (error: unknown) => {
        if (cancelled) return;
        const message = error instanceof Error ? error.message : String(error);
        setState({ id: source.id, doc: { status: "error", message } });
      },
    );
    return () => {
      cancelled = true;
    };
    // Re-read records come back as new objects; only a different source reopens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shelf, source?.id, loader]);

  if (!source || !loader) return { status: "unpaged" };
  // Until the effect catches up with a newly picked source, it is loading.
  return state.id === source.id ? state.doc : { status: "loading" };
}
