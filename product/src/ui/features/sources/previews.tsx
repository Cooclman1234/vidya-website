"use client";

import { useEffect, useState } from "react";
import type { FileSource, LinkSource, NoteSource } from "@/core/source/Source";
import { useApp } from "../../di/AppProvider";
import { Icon } from "../../primitives/Icon";
import { Loading } from "../../primitives/StatusBlock";
import s from "./previews.module.css";

const TEXT_TYPES = /^(text\/|application\/(json|xml|x-yaml|javascript))/;
const TEXT_EXTENSIONS = /\.(md|txt|csv|json|ya?ml|tex|py|js|ts|java|c|cpp|rs|go|html|css)$/i;

type Loaded =
  | { state: "loading" }
  | { state: "missing" }
  | { state: "ready"; url: string; text?: string };

/** Reads the stored bytes and shows them the best way the browser can. */
export function FilePreview({ source }: { source: FileSource }) {
  const app = useApp();
  const [file, setFile] = useState<Loaded>({ state: "loading" });

  const isText = TEXT_TYPES.test(source.mimeType) || TEXT_EXTENSIONS.test(source.fileName);

  useEffect(() => {
    let url: string | undefined;
    let cancelled = false;
    setFile({ state: "loading" });

    app.sources.readFile(source.id).then(async (blob) => {
      if (cancelled) return;
      if (!blob) return setFile({ state: "missing" });
      url = URL.createObjectURL(blob);
      const text = isText ? await blob.text() : undefined;
      if (!cancelled) setFile({ state: "ready", url, text });
    });

    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [app, source.id, isText]);

  if (file.state === "loading") return <Loading label="Opening file" />;
  if (file.state === "missing") {
    return (
      <Fallback source={source}>
        The file’s contents aren’t stored in this browser, so it can’t be shown here.
      </Fallback>
    );
  }

  const type = source.mimeType;
  if (type === "application/pdf") {
    return <iframe className={s.frame} src={file.url} title={source.title} />;
  }
  if (type.startsWith("image/")) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className={s.image} src={file.url} alt={source.title} />;
  }
  if (type.startsWith("video/")) return <video className={s.media} src={file.url} controls />;
  if (type.startsWith("audio/")) return <audio className={s.audio} src={file.url} controls />;
  if (file.text !== undefined) return <pre className={s.text}>{file.text}</pre>;

  return (
    <Fallback source={source} downloadUrl={file.url}>
      This kind of file can’t be previewed in the browser yet.
    </Fallback>
  );
}

function Fallback({
  source,
  downloadUrl,
  children,
}: {
  source: FileSource;
  downloadUrl?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={s.fallback}>
      <span className={s.bigIcon}>
        <Icon name="file" size={28} />
      </span>
      <p className="h4">{source.fileName}</p>
      <p className="small">{source.detail}</p>
      <p className="small">{children}</p>
      {downloadUrl && (
        <a className="btn btn--ghost btn--sm" href={downloadUrl} download={source.fileName}>
          Download
        </a>
      )}
    </div>
  );
}

export function LinkPreview({ source }: { source: LinkSource }) {
  return (
    <div className={s.fallback}>
      <span className={s.bigIcon}>
        <Icon name="link" size={28} />
      </span>
      <p className="h4">{source.title}</p>
      <p className={s.url}>{source.url}</p>
      <a className="btn btn--ghost btn--sm" href={source.url} target="_blank" rel="noreferrer noopener">
        Open in a new tab <Icon name="external" size={14} />
      </a>
    </div>
  );
}

export function NotePreview({ source }: { source: NoteSource }) {
  return (
    <article className={s.note}>
      <h2 className="h4">{source.title}</h2>
      <div className={s.noteBody}>{source.body}</div>
    </article>
  );
}
