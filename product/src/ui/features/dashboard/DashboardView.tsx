"use client";

import { useEffect, useState } from "react";
import { useApp } from "../../di/AppProvider";
import { useLiveQuery } from "../../hooks/useLiveQuery";
import { TopBar } from "../../shell/TopBar";
import { Loading } from "../../primitives/StatusBlock";
import { formatToday, plural } from "../../format";
import { FolderDialog } from "./FolderDialog";
import { FolderGrid } from "./FolderGrid";
import s from "./DashboardView.module.css";

/** The first page after sign-in: a greeting and every folder. */
export function DashboardView() {
  const { session } = useApp();
  const user = session.currentUser();
  const [creating, setCreating] = useState(false);
  const [today, setToday] = useState<string | null>(null);

  // Set after mount: the server's clock and locale are not the reader's.
  useEffect(() => setToday(formatToday(new Date())), []);

  const overview = useLiveQuery(["folders", "sources", "sessions"], (app) => app.folders.overview(), []);

  const courses = overview.data?.filter((o) => o.folder.supportsSessions).length ?? 0;
  const projects = (overview.data?.length ?? 0) - courses;

  return (
    <>
      <TopBar />
      <main id="main" className="wrap">
        <section className={s.head}>
          <span className="eyebrow">{today ?? " "}</span>
          <h1 className="display h1">
            Good day, <span className="accent">{user.displayName}</span>.
          </h1>
          <p className="body muted" style={{ maxWidth: "52ch" }}>
            Every course you are taking lives in its own folder. Open one to add its lectures,
            tutorials and notes, then start a session.
          </p>
        </section>

        <hr className="rule" />

        <section className={s.folders} aria-labelledby="folders-heading">
          <div className={s.sectionHead}>
            <h2 id="folders-heading" className="eyebrow">
              Your folders
            </h2>
            {overview.status === "ready" && overview.data.length > 0 && (
              <p className="small">
                {plural(courses, "course")}
                {projects > 0 && ` · ${plural(projects, "project")}`}
              </p>
            )}
          </div>

          {overview.status === "loading" && <Loading label="Loading folders" />}
          {overview.status === "error" && <p className="error-text">{overview.error.message}</p>}
          {overview.status === "ready" && (
            <FolderGrid items={overview.data} onAdd={() => setCreating(true)} />
          )}
        </section>
      </main>

      <FolderDialog open={creating} onClose={() => setCreating(false)} />
    </>
  );
}
