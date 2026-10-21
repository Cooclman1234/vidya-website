"use client";

import { useCallback, useMemo, useState } from "react";
import type { FocusMark, SourceFocus } from "@/core/chat/SourceFocus";
import type { Id } from "@/core/shared/types";
import { useApp } from "../../di/AppProvider";
import { useLiveQuery } from "../../hooks/useLiveQuery";
import { Icon } from "../../primitives/Icon";
import { Loading, NotFound } from "../../primitives/StatusBlock";
import { TopBar } from "../../shell/TopBar";
import { dashboardPath, folderPath } from "../../routes";
import { ChatPanel } from "./ChatPanel";
import { SourceViewer } from "./SourceViewer";
import { useTutorModel } from "./useTutorModel";
import t from "./Tabs.module.css";
import s from "./WorkstationView.module.css";

/** On a narrow screen only one half shows at a time. */
type Half = "sources" | "chats";

/**
 * The session workstation, split in half. Left: the session's chosen
 * sources, to read through. Right: its chats — by default the lesson (or
 * tutorial) chat and an extra notes chat. Bottom: the status bar.
 *
 * The halves are joined by the focus: the page open on the left goes with
 * every question on the right, and a question's page mark jumps back to it.
 * Pages ticked on the left are attached to the next question. As the tutor
 * explains, the left turns to the page each part of its answer is about.
 */
export function WorkstationView({ folderId, sessionId }: { folderId: Id; sessionId: Id }) {
  const app = useApp();
  const threads = app.chat.threads.all();
  const [activeSource, setActiveSource] = useState<Id | null>(null);
  const [activeThread, setActiveThread] = useState(threads[0].id);
  const [pages, setPages] = useState<Record<Id, number>>({});
  const [focus, setFocus] = useState<SourceFocus | null>(null);
  const [excluded, setExcluded] = useState<Set<Id>>(new Set());
  const [half, setHalf] = useState<Half>("chats");
  /** Pages ticked to go with the next question, in the order they were ticked. */
  const [attached, setAttached] = useState<FocusMark[]>([]);
  const tutor = useTutorModel();

  const toggleAttached = useCallback((mark: FocusMark) => {
    const same = (m: FocusMark) => m.sourceId === mark.sourceId && m.location?.number === mark.location?.number;
    setAttached((prev) => (prev.some(same) ? prev.filter((m) => !same(m)) : [...prev, mark]));
  }, []);
  const clearAttached = useCallback(() => setAttached([]), []);

  const turnPage = useCallback(
    (sourceId: Id, page: number) => setPages((prev) => (prev[sourceId] === page ? prev : { ...prev, [sourceId]: page })),
    [],
  );

  /** Opens the source (and page) a mark points at. On a phone, a click also switches to the sources. */
  const showPage = useCallback(
    (mark: FocusMark) => {
      setActiveSource(mark.sourceId);
      if (mark.location) turnPage(mark.sourceId, mark.location.number - 1);
    },
    [turnPage],
  );
  const jumpTo = (mark: FocusMark) => {
    showPage(mark);
    setHalf("sources");
  };

  const query = useLiveQuery(
    ["folders", "sessions", "sources"],
    async ({ folders, studySessions, sources }) => {
      const [folder, session] = await Promise.all([folders.get(folderId), studySessions.get(sessionId)]);
      if (!folder || !session || session.folderId !== folder.id) return null;
      return { folder, session, sources: await sources.many(session.sourceIds) };
    },
    [folderId, sessionId],
  );

  // In a lesson, while the student goes through their check's answers: the earlier lectures
  // the questions point to, so their slides can be shown. They go once the lesson begins.
  const reference = useLiveQuery(
    ["plans", "sources"],
    async ({ lessons, sources }) => {
      const plan = await lessons.plan(sessionId);
      if (!plan?.check.results || plan.check.done) return [];
      const ids = new Set(plan.prerequisites.flatMap((item) => (item.taughtIn ? [item.taughtIn.sourceId] : [])));
      return ids.size ? sources.many([...ids]) : [];
    },
    [sessionId],
  );

  const data = query.data;
  const context = useMemo(
    () => data?.sources.filter((src) => !excluded.has(src.id)) ?? [],
    [data, excluded],
  );

  const toggleContext = (sourceId: Id) =>
    setExcluded((prev) => {
      const next = new Set(prev);
      if (next.has(sourceId)) next.delete(sourceId);
      else next.add(sourceId);
      return next;
    });

  if (query.status !== "ready" || !data) {
    return (
      <>
        <TopBar crumbs={[{ label: "Dashboard", href: dashboardPath() }]} />
        <main className="wrap">
          {query.status === "loading" && <Loading label="Opening session" />}
          {query.status === "error" && <p className="error-text">{query.error.message}</p>}
          {query.status === "ready" && (
            <NotFound title="This session doesn’t exist." body="It may have been deleted, or the link is wrong." />
          )}
        </main>
      </>
    );
  }

  const { folder, session, sources } = data;
  // Earlier lectures are shown, never used in the chats: they are "out" of the chat in the viewer.
  const earlier = (reference.data ?? []).filter((src) => !sources.some((x) => x.id === src.id));
  const shown = earlier.length ? [...sources, ...earlier] : sources;
  const out = earlier.length ? new Set([...excluded, ...earlier.map((x) => x.id)]) : excluded;
  const toggleShown = (id: Id) => {
    if (!earlier.some((x) => x.id === id)) toggleContext(id);
  };

  return (
    <div className={s.screen}>
      <TopBar
        full
        crumbs={[
          { label: "Dashboard", href: dashboardPath() },
          { label: folder.name, href: folderPath(folder.id) },
          { label: session.title },
        ]}
      />

      <div className={s.switcher} role="group" aria-label="Show">
        {(["sources", "chats"] as const).map((h) => (
          <button
            key={h}
            type="button"
            className={s.switch}
            aria-pressed={half === h}
            onClick={() => setHalf(h)}
          >
            <Icon name={h === "sources" ? "file" : "chat"} size={14} />
            {h === "sources" ? `Sources (${sources.length})` : "Chats"}
          </button>
        ))}
      </div>

      <div className={s.body}>
        <SourceViewer
          session={session}
          sources={shown}
          activeId={activeSource}
          onSelect={setActiveSource}
          pages={pages}
          onPageChange={turnPage}
          excluded={out}
          onToggleContext={toggleShown}
          onFocusChange={setFocus}
          attached={attached}
          onToggleAttached={toggleAttached}
          className={half === "sources" ? s.halfShown : s.halfHidden}
        />

        <main id="main" className={`${s.chats} ${half === "chats" ? s.halfShown : s.halfHidden}`}>
          <div className={t.tabs} role="tablist" aria-label="Chats">
            {threads.map((thread) => {
              const selected = thread.id === activeThread;
              return (
                <div key={thread.id} className={`${t.tab} ${selected ? t.tabActive : ""}`}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    className={t.tabButton}
                    onClick={() => setActiveThread(thread.id)}
                  >
                    <Icon name="chat" size={14} />
                    <span className={t.tabLabel}>{thread.label(session)}</span>
                  </button>
                </div>
              );
            })}
          </div>

          <div className={s.pane}>
            {threads.map((thread) => (
              <ChatPanel
                key={thread.id}
                session={session}
                thread={thread}
                context={context}
                sources={sources}
                focus={focus}
                onJump={jumpTo}
                onTutorShows={showPage}
                attached={attached}
                onToggleAttached={toggleAttached}
                onSent={clearAttached}
                models={tutor.models}
                model={tutor.model}
                modelsReady={!tutor.loading}
                onModelChange={tutor.choose}
                active={thread.id === activeThread}
              />
            ))}
          </div>
        </main>
      </div>

      <footer className={s.status}>
        <span className={s.statusItem}>
          <span className={s.statusMark} data-leads={session.mode.tutorLeads} />
          {session.label}
        </span>
        <span className={s.statusItem}>
          {context.length}/{sources.length} sources in context
        </span>
        <span className={`${s.statusItem} ${s.statusRight}`}>
          <span className={s.dot} data-on={Boolean(tutor.model)} />
          {tutor.loading ? "Tutor…" : tutor.model ? tutor.model.label : "Tutor not set up"}
        </span>
      </footer>
    </div>
  );
}
