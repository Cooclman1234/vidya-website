"use client";

import { useEffect, useRef, useState } from "react";
import { PageSurface } from "./PageSurface";
import { unitLabel, type PagedDocument } from "./types";
import s from "./PageViewer.module.css";

/**
 * Every page of a document as a small picture, to jump straight to one.
 * Pictures are only drawn once they scroll into view. With `onTogglePick`,
 * each picture also gets a box to pick its page, as in PageViewer.
 */
export function PageThumbnails({
  document,
  current,
  onSelect,
  picked,
  onTogglePick,
  pickLabel = "Pick",
  width = 128,
  className = "",
}: {
  document: PagedDocument;
  current: number;
  onSelect: (page: number) => void;
  /** The picked pages (0-based). */
  picked?: ReadonlySet<number>;
  onTogglePick?: (page: number) => void;
  pickLabel?: string;
  /** Each picture's width in CSS pixels. */
  width?: number;
  className?: string;
}) {
  const list = useRef<HTMLOListElement>(null);
  const unit = unitLabel(document.unit);

  // Open with the current page in view.
  useEffect(() => {
    list.current
      ?.querySelector<HTMLElement>(`[data-index="${current}"]`)
      ?.scrollIntoView({ block: "nearest" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [document]);

  return (
    <ol
      ref={list}
      className={`${s.thumbs} ${className}`}
      style={{ gridTemplateColumns: `repeat(auto-fill, ${width}px)` }}
      aria-label={unitLabel(document.unit, true)}
    >
      {Array.from({ length: document.pageCount }, (_, i) => (
        <li key={i} data-index={i} className={s.thumbItem} data-picked={picked?.has(i) ?? false}>
          <button
            type="button"
            className={s.thumb}
            aria-current={i === current ? "page" : undefined}
            aria-label={`${unit} ${i + 1}`}
            onClick={() => onSelect(i)}
          >
            <Thumbnail document={document} index={i} width={width} />
            {!onTogglePick && <span className={s.thumbNumber}>{i + 1}</span>}
          </button>
          {onTogglePick && (
            <label className={s.thumbPick}>
              <span className={s.thumbNumber}>{i + 1}</span>
              <input
                type="checkbox"
                className={s.thumbPickBox}
                checked={picked?.has(i) ?? false}
                onChange={() => onTogglePick(i)}
                aria-label={`${pickLabel}: ${unit} ${i + 1}`}
              />
            </label>
          )}
        </li>
      ))}
    </ol>
  );
}

function Thumbnail({ document, index, width }: { document: PagedDocument; index: number; width: number }) {
  const box = useRef<HTMLSpanElement>(null);
  const [seen, setSeen] = useState(false);
  const { width: w, height: h } = document.pageSize(index);

  useEffect(() => {
    const el = box.current;
    if (!el || seen) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setSeen(true);
      },
      { rootMargin: "200px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [seen]);

  return (
    // A fixed size, not an aspect ratio: in the grid, a ratio let the box grow past its column.
    <span ref={box} className={s.thumbPage} style={{ width, height: Math.round((width * h) / w) }}>
      {seen && <PageSurface document={document} index={index} width={width} />}
    </span>
  );
}
