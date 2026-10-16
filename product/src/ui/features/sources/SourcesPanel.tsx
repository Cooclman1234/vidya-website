"use client";

import { useRef, useState, type DragEvent } from "react";
import type { Id } from "@/core/shared/types";
import { SOURCE_TITLE_MAX, type Source } from "@/core/source/Source";
import { useApp } from "../../di/AppProvider";
import { useAction } from "../../hooks/useAction";
import { ConfirmDialog } from "../../primitives/ConfirmDialog";
import { Dialog } from "../../primitives/Dialog";
import { TextArea, TextField } from "../../primitives/Field";
import { Icon } from "../../primitives/Icon";
import { plural } from "../../format";
import { SourceList } from "./SourceList";
import { presenterFor } from "./presenters";
import s from "./SourcesPanel.module.css";

/**
 * The folder-wide sources: drop or pick files, paste a link, write a note.
 * Every lecture, tutorial sheet, note and link for the course goes here, and
 * every session in the folder picks from them.
 */
export function SourcesPanel({
  folderId,
  sources,
  sessions,
}: {
  folderId: Id;
  sources: readonly Source[];
  /** Whether the folder has sessions that draw on these sources. */
  sessions: boolean;
}) {
  const app = useApp();
  const fileInput = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [linking, setLinking] = useState(false);
  const [writing, setWriting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState<Source | null>(null);
  const [removing, setRemoving] = useState<Source | null>(null);

  const upload = useAction(async (files: File[]) => {
    const { rejected } = await app.sources.addFiles(folderId, files);
    setNotice(rejected.length ? `Too large to add (50 MB limit): ${rejected.join(", ")}` : null);
  });

  const addFiles = (list: FileList | null) => {
    const files = list ? Array.from(list) : [];
    if (files.length) void upload.run(files);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  };

  return (
    <section className={s.panel} aria-labelledby="sources-heading">
      <div className={s.head}>
        <div>
          <h2 id="sources-heading" className="eyebrow">
            Folder sources
          </h2>
          <p className="small" style={{ marginTop: 8 }}>
            Every lecture, tutorial, note and link for the course.
            {sessions ? " Sessions pick from these." : ""}
          </p>
        </div>
        <span className="small" style={{ whiteSpace: "nowrap" }}>
          {plural(sources.length, "source")}
        </span>
      </div>

      <div
        className={`${s.drop} ${dragging ? s.dropActive : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={onDrop}
      >
        <span className={s.dropIcon}>
          <Icon name="upload" size={22} />
        </span>
        <div className={s.dropText}>
          <p className={s.dropTitle}>
            {upload.pending ? "Adding files…" : dragging ? "Drop to add" : "Drop files here"}
          </p>
          <p className="small">Lecture slides, tutorial sheets, readings — up to 50 MB each.</p>
        </div>
        <div className={s.dropActions}>
          <button type="button" className="btn btn--primary btn--sm" onClick={() => fileInput.current?.click()}>
            <Icon name="file" size={14} /> Choose files
          </button>
          <button
            type="button"
            className={`btn btn--ghost btn--sm ${linking ? s.on : ""}`}
            aria-expanded={linking}
            onClick={() => setLinking((v) => !v)}
          >
            <Icon name="link" size={14} /> Add link
          </button>
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => setWriting(true)}>
            <Icon name="note" size={14} /> Write note
          </button>
        </div>
        <input
          ref={fileInput}
          type="file"
          multiple
          hidden
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {linking && <LinkForm folderId={folderId} onDone={() => setLinking(false)} />}

      {(notice || upload.error) && <p className="error-text">{upload.error ?? notice}</p>}

      <SourceList
        sources={sources}
        empty="No sources yet. Add the course’s lectures, tutorials and notes."
        onOpen={setPreviewing}
        onRemove={setRemoving}
      />

      <NoteDialog folderId={folderId} open={writing} onClose={() => setWriting(false)} />

      <Dialog
        open={previewing !== null}
        onClose={() => setPreviewing(null)}
        eyebrow={previewing ? `${presenterFor(previewing).label} · ${previewing.detail}` : undefined}
        title={previewing?.title ?? ""}
        width={880}
      >
        {previewing && <PreviewBody source={previewing} />}
      </Dialog>

      <ConfirmDialog
        open={removing !== null}
        onClose={() => setRemoving(null)}
        title="Remove this source?"
        body={`“${removing?.title ?? ""}” will be removed from the folder and from any session that uses it.`}
        confirmLabel="Remove source"
        onConfirm={async () => {
          if (removing) await app.sources.remove(removing.id);
        }}
      />
    </section>
  );
}

function PreviewBody({ source }: { source: Source }) {
  const { Preview } = presenterFor(source);
  return <Preview source={source} />;
}

function LinkForm({ folderId, onDone }: { folderId: Id; onDone: () => void }) {
  const app = useApp();
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const add = useAction(() => app.sources.addLink(folderId, { url, title }));

  return (
    <form
      className={s.linkForm}
      onSubmit={async (e) => {
        e.preventDefault();
        if ((await add.run()).ok) onDone();
      }}
      noValidate
    >
      <TextField
        label="Link"
        placeholder="https://…"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        inputMode="url"
        autoFocus
      />
      <TextField
        label="Title"
        tag="Optional"
        placeholder="Defaults to the site name"
        value={title}
        max={SOURCE_TITLE_MAX}
        onChange={(e) => setTitle(e.target.value)}
      />
      <div className={s.linkActions}>
        <button type="button" className="btn btn--quiet" onClick={onDone}>
          Cancel
        </button>
        <button type="submit" className="btn btn--primary" disabled={add.pending || !url.trim()}>
          Add link
        </button>
      </div>
      {add.error && <p className="error-text">{add.error}</p>}
    </form>
  );
}

function NoteDialog({ folderId, open, onClose }: { folderId: Id; open: boolean; onClose: () => void }) {
  const app = useApp();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const add = useAction(() => app.sources.addNote(folderId, { title, body }));

  const close = () => {
    setTitle("");
    setBody("");
    add.clearError();
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      eyebrow="New source"
      title="Write a note"
      width={640}
      onSubmit={async () => {
        if ((await add.run()).ok) close();
      }}
      footer={
        <>
          <button type="button" className="btn btn--quiet" onClick={close}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary" disabled={add.pending || !title.trim() || !body.trim()}>
            Add note
          </button>
        </>
      }
    >
      <TextField
        label="Title"
        placeholder="e.g. Lecture 3 — my notes"
        value={title}
        max={SOURCE_TITLE_MAX}
        onChange={(e) => setTitle(e.target.value)}
        autoFocus
      />
      <TextArea
        label="Note"
        placeholder="Paste or write anything you want sessions to be able to draw on."
        rows={10}
        value={body}
        onChange={(e) => setBody(e.target.value)}
      />
      {add.error && <p className="error-text">{add.error}</p>}
    </Dialog>
  );
}
