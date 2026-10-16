"use client";

import { useEffect, useState } from "react";
import { FOLDER_DESCRIPTION_MAX, FOLDER_NAME_MAX, type Folder } from "@/core/folder/Folder";
import { SelfLearningProject, UniversityCourse } from "@/core/folder/FolderKind";
import { useApp } from "../../di/AppProvider";
import { useAction } from "../../hooks/useAction";
import { Dialog } from "../../primitives/Dialog";
import { TextArea, TextField } from "../../primitives/Field";
import { Toggle } from "../../primitives/Toggle";
import s from "./FolderDialog.module.css";

/**
 * Creates a folder, or edits one when `folder` is given. New folders are
 * university courses; switching the toggle off shows the self-learning kind,
 * which is still in beta and can't be created yet. The kind is chosen once,
 * at creation — it decides what the folder can hold.
 */
export function FolderDialog({
  open,
  onClose,
  folder,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  folder?: Folder;
  onSaved?: (folder: Folder) => void;
}) {
  const app = useApp();
  const editing = Boolean(folder);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isCourse, setIsCourse] = useState(true);

  const save = useAction(async () =>
    folder
      ? app.folders.update(folder.id, { name, description })
      : app.folders.create({
          name,
          description,
          kindId: (isCourse ? UniversityCourse : SelfLearningProject).id,
        }),
  );

  // Fresh form each time it opens.
  useEffect(() => {
    if (!open) return;
    setName(folder?.name ?? "");
    setDescription(folder?.description ?? "");
    setIsCourse(folder ? folder.kind.id === UniversityCourse.id : true);
    save.clearError();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, folder]);

  const kind = isCourse ? UniversityCourse : SelfLearningProject;
  const blocked = !editing && kind.beta;

  const submit = async () => {
    if (blocked) return;
    const result = await save.run();
    if (result.ok) {
      onSaved?.(result.value);
      onClose();
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      eyebrow={editing ? "Edit folder" : "New folder"}
      title={editing ? "Folder details" : "What are you learning?"}
      onSubmit={submit}
      footer={
        <>
          <button type="button" className="btn btn--quiet" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary" disabled={save.pending || blocked || !name.trim()}>
            {save.pending ? "Saving…" : editing ? "Save changes" : "Create folder"}
          </button>
        </>
      }
    >
      <TextField
        label="Name"
        placeholder={isCourse ? "e.g. Linear Algebra II" : "e.g. Learning Rust"}
        value={name}
        max={FOLDER_NAME_MAX}
        onChange={(e) => setName(e.target.value)}
        autoFocus
        required
      />

      <TextArea
        label="Description"
        tag="Optional"
        placeholder="What it covers, what you want out of it, the exam date…"
        hint="Worth writing: Vidya uses it to understand what this folder is for."
        value={description}
        max={FOLDER_DESCRIPTION_MAX}
        onChange={(e) => setDescription(e.target.value)}
      />

      {editing ? (
        <p className="small">
          <span className="chip" style={{ marginRight: 10 }}>
            {kind.label}
          </span>
          The type is set when a folder is created.
        </p>
      ) : (
        <Toggle
          label="This is a university course"
          checked={isCourse}
          onChange={setIsCourse}
          description={
            <>
              <strong style={{ fontWeight: 800, color: "var(--ink)" }}>{kind.label}.</strong> {kind.summary}
            </>
          }
        />
      )}

      {blocked && (
        <div className={s.beta} role="status">
          <span className="chip">Beta</span>
          <p>
            <strong>{kind.label}s are still in the works.</strong> We are building them now, but
            they can’t be created yet. For the moment, every folder is a university course.
          </p>
        </div>
      )}

      {save.error && <p className="error-text">{save.error}</p>}
    </Dialog>
  );
}
