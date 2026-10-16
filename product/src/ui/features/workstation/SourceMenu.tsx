"use client";

import { useEffect, useRef } from "react";
import type { Id } from "@/core/shared/types";
import type { Source } from "@/core/source/Source";
import type { StudySession } from "@/core/study/StudySession";
import { PageThumbnails, unitLabel, type PagedDocument } from "@/lib/page-viewer";
import { Icon } from "../../primitives/Icon";
import { presenterFor } from "../sources/presenters";
import s from "./SourceMenu.module.css";

/**
 * The menu over the source half: the session's sources, to switch between
 * and take in or out of the chats, and every page of the open one, to jump to.
 */
export function SourceMenu({
  id,
  session,
  sources,
  active,
  onSelect,
  excluded,
  onToggleContext,
  document,
  page,
  picked,
  onTogglePick,
  onJump,
  onClose,
}: {
  id: string;
  session: StudySession;
  sources: readonly Source[];
  active: Source;
  onSelect: (id: Id) => void;
  excluded: ReadonlySet<Id>;
  onToggleContext: (id: Id) => void;
  /** The open source's pages, when it has them. */
  document: PagedDocument | null;
  page: number;
  /** The open source's pages ticked to go with the next question. */
  picked: ReadonlySet<number>;
  onTogglePick?: (page: number) => void;
  onJump: (page: number) => void;
  onClose: () => void;
}) {
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    panel.current?.querySelector<HTMLElement>("[aria-current='true']")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <div className={s.scrim} onClick={onClose} aria-hidden="true" />
      <div ref={panel} id={id} className={s.panel} role="dialog" aria-label="Sources and pages">
        <header className={s.head}>
          <span className={`chip ${session.mode.tutorLeads ? "chip--accent" : ""}`}>{session.label}</span>
          <span className={s.title}>{session.title}</span>
        </header>

        <section className={s.section} aria-labelledby={`${id}-sources`}>
          <h2 id={`${id}-sources`} className={s.heading}>
            Sources <span className={s.count}>{sources.length}</span>
          </h2>
          <ul className={s.sources}>
            {sources.map((source) => {
              const current = source.id === active.id;
              const inChat = !excluded.has(source.id);
              return (
                <li key={source.id} className={s.source} data-current={current} data-out={!inChat}>
                  <button
                    type="button"
                    className={s.pick}
                    aria-current={current}
                    onClick={() => onSelect(source.id)}
                  >
                    <Icon name={presenterFor(source).icon} size={16} />
                    <span className={s.pickText}>
                      <span className={s.pickTitle}>{source.title}</span>
                      <span className={s.pickDetail}>{source.detail}</span>
                    </span>
                  </button>
                  <label className={s.inChat} title="Whether the chats answer from this source">
                    <input
                      type="checkbox"
                      className={s.check}
                      checked={inChat}
                      onChange={() => onToggleContext(source.id)}
                      aria-label={`Use “${source.title}” in chat`}
                    />
                    <span>In chat</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </section>

        {document && (
          <section className={`${s.section} ${s.pagesSection}`} aria-labelledby={`${id}-pages`}>
            <h2 id={`${id}-pages`} className={s.heading}>
              {unitLabel(document.unit, true)} <span className={s.count}>{document.pageCount}</span>
            </h2>
            <PageThumbnails
              document={document}
              current={page}
              onSelect={onJump}
              picked={picked}
              onTogglePick={onTogglePick}
              pickLabel="Add to message"
              width={document.unit === "slide" ? 150 : 96}
            />
          </section>
        )}
      </div>
    </>
  );
}
