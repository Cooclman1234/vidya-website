"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Id } from "@/core/shared/types";
import { useApp } from "../../di/AppProvider";
import { useLiveQuery } from "../../hooks/useLiveQuery";
import { ConfirmDialog } from "../../primitives/ConfirmDialog";
import { Icon } from "../../primitives/Icon";
import { Loading, NotFound } from "../../primitives/StatusBlock";
import { TopBar } from "../../shell/TopBar";
import { dashboardPath } from "../../routes";
import { FolderDialog } from "../dashboard/FolderDialog";
import { SourcesPanel } from "../sources/SourcesPanel";
import { SessionsSection } from "./SessionsSection";
import s from "./FolderView.module.css";

/**
 * Inside a folder: its name becomes the page heading, the folder-wide
 * sources (lectures, tutorials, notes, links) sit alongside, and — when the
 * folder's kind supports them — its sessions. What appears is decided by the
 * kind's capabilities, not its id.
 */
export function FolderView({ folderId }: { folderId: Id }) {
  const app = useApp();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const query = useLiveQuery(
    ["folders", "sources", "sessions"],
    async ({ folders, sources, studySessions }) => {
      const folder = await folders.get(folderId);
      if (!folder) return null;
      const [folderSources, folderSessions] = await Promise.all([
        sources.inFolder(folderId),
        folder.supportsSessions ? studySessions.inFolder(folderId) : Promise.resolve([]),
      ]);
      return { folder, sources: folderSources, sessions: folderSessions };
    },
    [folderId],
  );

  const data = query.data;

  return (
    <>
      <TopBar crumbs={[{ label: "Dashboard", href: dashboardPath() }, { label: data?.folder.name ?? "Folder" }]} />
      <main id="main" className="wrap">
        {query.status === "loading" && <Loading label="Opening folder" />}
        {query.status === "error" && <p className="error-text">{query.error.message}</p>}
        {query.status === "ready" && !data && (
          <NotFound title="This folder doesn’t exist." body="It may have been deleted, or the link is wrong." />
        )}

        {data && (
          <>
            <header className={s.head}>
              <div className={s.titleBlock}>
                <span className="eyebrow">
                  {data.folder.kind.label}
                  {data.folder.kind.beta && " · Beta"}
                </span>
                <h1 className="display h2">{data.folder.name}</h1>
                {data.folder.description && <p className="body muted">{data.folder.description}</p>}
              </div>
              <div className={s.actions}>
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => setEditing(true)}>
                  <Icon name="edit" size={14} /> Edit
                </button>
                <button type="button" className="btn btn--quiet btn--sm" onClick={() => setDeleting(true)}>
                  <Icon name="trash" size={14} /> Delete
                </button>
              </div>
            </header>

            <hr className="rule" />

            <div className={`${s.body} ${data.folder.supportsSessions ? s.bodySplit : ""}`}>
              {data.folder.supportsSessions ? (
                <SessionsSection folder={data.folder} sessions={data.sessions} sources={data.sources} />
              ) : (
                <aside className={s.note}>
                  <span className="eyebrow">{data.folder.kind.beta ? "In beta" : "How this folder works"}</span>
                  <p className="body muted">{data.folder.kind.summary}</p>
                </aside>
              )}
              <SourcesPanel
                folderId={data.folder.id}
                sources={data.sources}
                sessions={data.folder.supportsSessions}
              />
            </div>

            <FolderDialog open={editing} onClose={() => setEditing(false)} folder={data.folder} />
            <ConfirmDialog
              open={deleting}
              onClose={() => setDeleting(false)}
              title={`Delete “${data.folder.name}”?`}
              body="The folder, its sources, its sessions and their chats will all be deleted."
              confirmLabel="Delete folder"
              onConfirm={async () => {
                // Leave first, so the page never renders its own "not found".
                router.push(dashboardPath());
                await app.folders.remove(data.folder.id);
              }}
            />
          </>
        )}
      </main>
    </>
  );
}
