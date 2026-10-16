"use client";

import Link from "next/link";
import { useState } from "react";
import type { Folder } from "@/core/folder/Folder";
import type { Source } from "@/core/source/Source";
import type { StudySession } from "@/core/study/StudySession";
import { useApp } from "../../di/AppProvider";
import { ConfirmDialog } from "../../primitives/ConfirmDialog";
import { Icon } from "../../primitives/Icon";
import { PlusSign } from "../../primitives/PlusSign";
import { formatShortDate, plural } from "../../format";
import { sessionPath } from "../../routes";
import { StartSessionDialog } from "./StartSessionDialog";
import s from "./SessionsSection.module.css";

/** A course folder's lesson and tutorial sessions, newest first, and the way to start another. */
export function SessionsSection({
  folder,
  sessions,
  sources,
}: {
  folder: Folder;
  sessions: readonly StudySession[];
  sources: readonly Source[];
}) {
  const app = useApp();
  const [starting, setStarting] = useState(false);
  const [removing, setRemoving] = useState<StudySession | null>(null);

  return (
    <section className={s.section} aria-labelledby="sessions-heading">
      <div className={s.head}>
        <div>
          <h2 id="sessions-heading" className="eyebrow">
            Sessions
          </h2>
          <p className="small" style={{ marginTop: 8 }}>
            A lesson or a tutorial, each based on the sources you choose.
          </p>
        </div>
        {sessions.length > 0 && (
          <button type="button" className="btn btn--primary" onClick={() => setStarting(true)}>
            <PlusSign size={12} /> Start a session
          </button>
        )}
      </div>

      {sessions.length === 0 ? (
        <button type="button" className={s.first} onClick={() => setStarting(true)}>
          <span className={s.firstSign}>
            <PlusSign size={18} />
          </span>
          <span>
            <span className={s.firstTitle}>Start your first session</span>
            <span className={s.firstHint}>
              Choose a lesson or a tutorial, then pick the material it covers.
            </span>
          </span>
        </button>
      ) : (
        <ol className={s.list}>
          {sessions.map((session, i) => (
            <li key={session.id} className={s.row}>
              <Link href={sessionPath(session)} className={s.open}>
                <span className={s.n}>{String(sessions.length - i).padStart(2, "0")}</span>
                <span className={s.body}>
                  <span className={s.title}>{session.title}</span>
                  <span className={s.meta}>
                    <span className={`chip ${session.mode.tutorLeads ? "chip--accent" : ""}`}>
                      {session.label}
                    </span>
                    <span>{plural(session.sourceIds.length, "source")}</span>
                    <span>{formatShortDate(session.createdAt)}</span>
                  </span>
                </span>
                <Icon name="arrow" size={18} className={s.arrow} />
              </Link>
              <button
                type="button"
                className={s.remove}
                onClick={() => setRemoving(session)}
                aria-label={`Delete ${session.title}`}
                title="Delete session"
              >
                <Icon name="trash" size={16} />
              </button>
            </li>
          ))}
        </ol>
      )}

      <StartSessionDialog open={starting} onClose={() => setStarting(false)} folder={folder} sources={sources} />

      <ConfirmDialog
        open={removing !== null}
        onClose={() => setRemoving(null)}
        title="Delete this session?"
        body={`“${removing?.title ?? ""}” and its chats will be deleted. The sources stay in the folder.`}
        confirmLabel="Delete session"
        onConfirm={async () => {
          if (removing) await app.studySessions.remove(removing.id);
        }}
      />
    </section>
  );
}
