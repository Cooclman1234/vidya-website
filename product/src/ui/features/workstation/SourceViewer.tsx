"use client";

import { useEffect, useRef, useState } from "react";
import type { FocusMark, SourceFocus } from "@/core/chat/SourceFocus";
import type { Id } from "@/core/shared/types";
import { NoteSource, type Source } from "@/core/source/Source";
import type { StudySession } from "@/core/study/StudySession";
import { PageViewer, unitLabel, type PagedDocument } from "@/lib/page-viewer";
import { Icon } from "../../primitives/Icon";
import { Loading } from "../../primitives/StatusBlock";
import { presenterFor } from "../sources/presenters";
import { SourceMenu } from "./SourceMenu";
import { useDocumentShelf, useSourceDocument, type SourceDocument } from "./useSourceDocument";
import t from "./Tabs.module.css";
import s from "./SourceViewer.module.css";

/**
 * The left half of the workstation: the session's open source. With more than
 * one source, a tab strip like the chats' switches between them. PDFs and
 * slide decks are read a page at a time in the page viewer; other sources show
 * their preview. The menu button also switches sources, and jumps to any page.
 *
 * Whatever is on screen is reported through `onFocusChange`, so the chats know
 * which source and page "this" means. When the tutor turned to the page on
 * screen for a part of its answer, the bar says so.
 */
export function SourceViewer({
  session,
  sources,
  activeId,
  onSelect,
  pages,
  onPageChange,
  excluded,
  onToggleContext,
  onFocusChange,
  pointed,
  attached,
  onToggleAttached,
  className = "",
}: {
  session: StudySession;
  sources: readonly Source[];
  activeId: Id | null;
  onSelect: (id: Id) => void;
  /** The page each source was left on (0-based). */
  pages: Readonly<Record<Id, number>>;
  onPageChange: (sourceId: Id, page: number) => void;
  excluded: ReadonlySet<Id>;
  onToggleContext: (id: Id) => void;
  onFocusChange: (focus: SourceFocus | null) => void;
  /** The page the tutor turned to for a part of its answer, until the learner turns away. */
  pointed: FocusMark | null;
  /** Pages ticked to go with the next question. */
  attached: readonly FocusMark[];
  onToggleAttached: (mark: FocusMark) => void;
  className?: string;
}) {
  const shelf = useDocumentShelf();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const active = sources.find((x) => x.id === activeId) ?? sources[0];
  const doc = useSourceDocument(shelf, active);
  const ready = doc.status === "ready" ? doc.document : null;
  const page = ready && active ? clampPage(pages[active.id] ?? 0, ready.pageCount) : 0;

  useFocusReport(active, doc, page, onFocusChange);
  const tutorShowing = Boolean(
    ready && pointed && pointed.sourceId === active?.id && pointed.location?.number === page + 1,
  );

  // The open source's ticked pages, and ticking one, in the viewer's 0-based terms.
  const picked = new Set(
    attached.filter((m) => m.sourceId === active?.id && m.location).map((m) => m.location!.number - 1),
  );
  const togglePick = (doc: PagedDocument, index: number) =>
    active &&
    onToggleAttached({
      sourceId: active.id,
      location: { unit: doc.unit, number: index + 1, count: doc.pageCount },
    });

  const closeMenu = () => {
    setMenuOpen(false);
    menuButton.current?.focus();
  };

  if (sources.length === 0 || !active) {
    return (
      <section className={`${s.viewer} ${className}`} aria-label="Session sources">
        <p className={s.empty}>
          This session’s sources were removed from the folder. Start a new session to pick others.
        </p>
      </section>
    );
  }

  const inContext = !excluded.has(active.id);

  return (
    <section className={`${s.viewer} ${className}`} aria-label="Session sources">
      {sources.length > 1 && (
        <div className={t.tabs} role="tablist" aria-label="Sources">
          {sources.map((source) => {
            const selected = source.id === active.id;
            return (
              <div
                key={source.id}
                className={`${t.tab} ${selected ? t.tabActive : ""} ${excluded.has(source.id) ? t.tabOut : ""}`}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls="source-stage"
                  className={t.tabButton}
                  onClick={() => onSelect(source.id)}
                  title={excluded.has(source.id) ? `${source.title} (not used in chat)` : source.title}
                >
                  <Icon name={presenterFor(source).icon} size={14} />
                  <span className={t.tabLabel}>{source.title}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      <header className={s.bar}>
        <button
          ref={menuButton}
          type="button"
          className={s.menuButton}
          aria-expanded={menuOpen}
          aria-controls="source-menu"
          aria-label={menuOpen ? "Close sources and pages" : "Sources and pages"}
          title="Sources and pages"
          onClick={() => (menuOpen ? closeMenu() : setMenuOpen(true))}
        >
          <Icon name={menuOpen ? "close" : "menu"} size={16} />
        </button>

        <div className={s.where}>
          {/* The tabs already name the source; then the bar gives its details. */}
          {sources.length > 1 ? (
            <span className={s.detail}>{active.detail}</span>
          ) : (
            <>
              <Icon name={presenterFor(active).icon} size={14} />
              <span className={s.sourceTitle} title={active.title}>
                {active.title}
              </span>
            </>
          )}
          {ready && (
            <span className={s.pageOf}>
              {unitLabel(ready.unit)} {page + 1} / {ready.pageCount}
            </span>
          )}
          {tutorShowing && ready && (
            <span className={s.pointed} role="status">
              Tutor is showing this {ready.unit}
            </span>
          )}
        </div>

        <label className={s.context} title="Whether the chats answer from this source">
          <input
            type="checkbox"
            className={s.check}
            checked={inContext}
            onChange={() => onToggleContext(active.id)}
          />
          <span className={s.contextLabel}>Use in chat</span>
        </label>
      </header>

      <div id="source-stage" className={s.stage} role={sources.length > 1 ? "tabpanel" : undefined}>
        <Stage
          source={active}
          doc={doc}
          page={page}
          onPageChange={(p) => onPageChange(active.id, p)}
          picked={picked}
          onTogglePick={ready ? (i) => togglePick(ready, i) : undefined}
        />

        {menuOpen && (
          <SourceMenu
            id="source-menu"
            session={session}
            sources={sources}
            active={active}
            onSelect={onSelect}
            excluded={excluded}
            onToggleContext={onToggleContext}
            document={ready}
            page={page}
            picked={picked}
            onTogglePick={ready ? (i) => togglePick(ready, i) : undefined}
            onJump={(p) => {
              onPageChange(active.id, p);
              closeMenu();
            }}
            onClose={closeMenu}
          />
        )}
      </div>
    </section>
  );
}

function Stage({
  source,
  doc,
  page,
  onPageChange,
  picked,
  onTogglePick,
}: {
  source: Source;
  doc: SourceDocument;
  page: number;
  onPageChange: (page: number) => void;
  picked: ReadonlySet<number>;
  onTogglePick?: (page: number) => void;
}) {
  switch (doc.status) {
    case "ready":
      return (
        <PageViewer
          key={source.id}
          document={doc.document}
          page={page}
          onPageChange={onPageChange}
          picked={picked}
          onTogglePick={onTogglePick}
          pickLabel="Add to message"
          label={source.title}
        />
      );
    case "loading":
      return (
        <div className={s.message}>
          <Loading label="Opening file" />
        </div>
      );
    case "missing":
      return (
        <p className={s.message}>The file’s contents aren’t stored in this browser, so it can’t be shown here.</p>
      );
    case "error":
      return (
        <p className={s.message}>
          This file couldn’t be opened: <span className="error-text">{doc.message}</span>
        </p>
      );
    case "unpaged": {
      const { Preview } = presenterFor(source);
      return (
        <div className={s.preview}>
          <Preview source={source} />
        </div>
      );
    }
  }
}

/**
 * Tells the chats what is on screen: the source, the page, and — once it has
 * been read — the page's text. Notes are their own text.
 */
function useFocusReport(
  source: Source | undefined,
  doc: SourceDocument,
  page: number,
  onFocusChange: (focus: SourceFocus | null) => void,
) {
  const report = useRef(onFocusChange);
  report.current = onFocusChange;
  const document = doc.status === "ready" ? doc.document : null;

  useEffect(() => {
    if (!source) {
      report.current(null);
      return;
    }
    if (!document) {
      report.current({
        sourceId: source.id,
        text: source instanceof NoteSource ? source.body : undefined,
      });
      return;
    }

    let cancelled = false;
    const location = { unit: document.unit, number: page + 1, count: document.pageCount };
    report.current({ sourceId: source.id, location });
    document.text(page).then(
      (text) => {
        if (!cancelled) report.current({ sourceId: source.id, location, text: text || undefined });
      },
      () => {},
    );
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source?.id, document, page]);
}

function clampPage(page: number, count: number): number {
  return Math.min(Math.max(0, page), Math.max(0, count - 1));
}
