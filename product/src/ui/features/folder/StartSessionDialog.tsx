"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Folder } from "@/core/folder/Folder";
import type { Id } from "@/core/shared/types";
import type { Source } from "@/core/source/Source";
import { SESSION_TITLE_MAX } from "@/core/study/StudySession";
import { useApp } from "../../di/AppProvider";
import { useAction } from "../../hooks/useAction";
import { ChoiceCards } from "../../primitives/ChoiceCards";
import { Dialog } from "../../primitives/Dialog";
import { TextField } from "../../primitives/Field";
import { Icon } from "../../primitives/Icon";
import { presenterFor } from "../sources/presenters";
import { sessionPath } from "../../routes";
import s from "./StartSessionDialog.module.css";

/**
 * Starting a session asks, in order: is it a lesson or a tutorial; for a
 * lesson, will you study it yourself or have Vidya recap it; what is it
 * called; and which of the folder's sources it covers. Then it opens the
 * workstation.
 */
export function StartSessionDialog({
  open,
  onClose,
  folder,
  sources,
}: {
  open: boolean;
  onClose: () => void;
  folder: Folder;
  sources: readonly Source[];
}) {
  const app = useApp();
  const router = useRouter();
  const kinds = app.studySessions.kinds.all();

  const [kindId, setKindId] = useState<string | null>(null);
  const [modeId, setModeId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [chosen, setChosen] = useState<Set<Id>>(new Set());

  const kind = kindId ? app.studySessions.kinds.get(kindId) : null;
  const modes = kind?.modes.all() ?? [];
  // A kind with one mode (a tutorial) doesn't ask for it.
  const askMode = modes.length > 1;
  const effectiveModeId = askMode ? modeId : (modes[0]?.id ?? null);

  const start = useAction(() =>
    app.studySessions.start({
      folderId: folder.id,
      title,
      kindId: kindId ?? "",
      modeId: effectiveModeId ?? "",
      sourceIds: [...chosen],
    }),
  );

  useEffect(() => {
    if (!open) return;
    setKindId(null);
    setModeId(null);
    setTitle("");
    setChosen(new Set());
    start.clearError();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const chooseKind = (id: string) => {
    setKindId(id);
    setModeId(null);
  };

  const toggle = (id: Id) =>
    setChosen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const allChosen = sources.length > 0 && chosen.size === sources.length;
  const ready = kind && effectiveModeId && title.trim() && chosen.size > 0;

  const submit = async () => {
    if (!ready) return;
    const result = await start.run();
    if (result.ok) router.push(sessionPath(result.value));
  };

  if (sources.length === 0) {
    return (
      <Dialog
        open={open}
        onClose={onClose}
        eyebrow="Start a session"
        title="Add sources first"
        width={480}
        footer={
          <button type="button" className="btn btn--primary" onClick={onClose}>
            Got it
          </button>
        }
      >
        <p className="body muted">
          A session is built on the folder’s sources, and this folder has none yet. Add the lecture
          slides, tutorial sheets or notes in <strong>Folder sources</strong>, then start the session.
        </p>
      </Dialog>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      eyebrow={`Start a session · ${folder.name}`}
      title="What are you working on?"
      width={720}
      onSubmit={submit}
      footer={
        <>
          <span className={s.summary}>
            {chosen.size} of {sources.length} sources
          </span>
          <button type="button" className="btn btn--quiet" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary" disabled={!ready || start.pending}>
            {start.pending ? "Starting…" : `Start ${kind ? kind.label.toLowerCase() : "session"}`}{" "}
            <Icon name="arrow" size={14} />
          </button>
        </>
      }
    >
      <ChoiceCards legend="Is this a lesson or a tutorial?" choices={kinds} value={kindId} onChange={chooseKind} />

      {kind && askMode && (
        <ChoiceCards
          legend={`How do you want to take this ${kind.label.toLowerCase()}?`}
          choices={modes}
          value={modeId}
          onChange={setModeId}
        />
      )}

      {kind && (
        <>
          <TextField
            label={`${kind.label} title`}
            placeholder={`e.g. ${kind.titleExample}`}
            value={title}
            max={SESSION_TITLE_MAX}
            onChange={(e) => setTitle(e.target.value)}
          />

          <fieldset className={s.sources}>
            <div className={s.sourcesHead}>
              <legend className={s.legend}>What material does it cover?</legend>
              <button
                type="button"
                className="btn btn--quiet btn--sm"
                onClick={() => setChosen(allChosen ? new Set() : new Set(sources.map((x) => x.id)))}
              >
                {allChosen ? "Clear all" : "Select all"}
              </button>
            </div>
            <ul className={s.sourceList}>
              {sources.map((source) => {
                const p = presenterFor(source);
                const on = chosen.has(source.id);
                return (
                  <li key={source.id}>
                    <label className={`${s.source} ${on ? s.sourceOn : ""}`}>
                      <input type="checkbox" checked={on} onChange={() => toggle(source.id)} className={s.check} />
                      <Icon name={p.icon} size={16} className={s.sourceIcon} />
                      <span className={s.sourceTitle}>{source.title}</span>
                      <span className={s.sourceDetail}>{source.detail}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        </>
      )}

      {start.error && <p className="error-text">{start.error}</p>}
    </Dialog>
  );
}
