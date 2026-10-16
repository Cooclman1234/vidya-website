"use client";

import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { PageSurface } from "./PageSurface";
import { unitLabel, type PagedDocument } from "./types";
import s from "./PageViewer.module.css";

/** How much of the previous and next page shows above and below the open one. */
const PEEK = 44;
/** The least space between two pages. */
const GAP = 14;
/** Room either side of the page; the right one holds the rail. */
const SIDE = 28;
/** Pages this far from the open one are drawn ahead of time. */
const AHEAD = 2;
/** The bar above each page that names it and holds its pick box. */
const HEADER = 30;

/**
 * Reads a paged document one page at a time. The open page sits in the
 * middle; the end of the previous page peeks out above it and the start of the
 * next one below, and either can be clicked to turn to it. Scrolling, the
 * arrow keys and the rail on the right turn pages too.
 *
 * Controlled: `page` (0-based) is the page to show, and `onPageChange` reports
 * every page the reader lands on — by scrolling, keys, the rail or a click.
 * Give it a `key` per document, so a new document starts fresh.
 *
 * With `onTogglePick`, each page gets a bar above it with its number and a
 * box to pick it (e.g. to attach it to a message); `picked` says which are.
 */
export function PageViewer({
  document,
  page,
  onPageChange,
  picked,
  onTogglePick,
  pickLabel = "Pick",
  label = "Document",
  className = "",
}: {
  document: PagedDocument;
  page: number;
  onPageChange: (page: number) => void;
  /** The picked pages (0-based). */
  picked?: ReadonlySet<number>;
  onTogglePick?: (page: number) => void;
  /** The pick box's label, e.g. "Add to message". */
  pickLabel?: string;
  /** Names the scrolling region for screen readers. */
  label?: string;
  className?: string;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [shown, setShown] = useState(page);
  /** The page this viewer last reported, so it doesn't scroll to its own reports. */
  const reported = useRef(page);
  const lastStep = useRef(0);

  const count = document.pageCount;
  const unit = unitLabel(document.unit);

  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Every page gets a slot the same height — the height of the tallest page
  // fitted to the space — so the neighbours always peek by the same amount.
  const ratios = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const { width, height } = document.pageSize(i);
        return height / width;
      }),
    [document, count],
  );
  const header = onTogglePick ? HEADER : 0;
  const layout = useMemo(() => {
    const tallest = Math.max(...ratios, 0.1);
    const availW = Math.max(40, size.w - SIDE * 2);
    const slotH = Math.max(60 + header, Math.min(size.h - 2 * (PEEK + GAP), availW * tallest + header));
    const gap = Math.max(GAP, (size.h - slotH) / 2 - PEEK);
    return { availW, slotH, gap, step: slotH + gap, pad: (size.h - slotH) / 2 };
  }, [ratios, size, header]);
  const { step } = layout;
  const ready = size.h > 0;

  // Turn to `page` when it changes from outside; keep the open page in place on resize.
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el || !ready) return;
    const target = page * step;
    const resized = lastStep.current !== step;
    lastStep.current = step;
    if (resized) {
      el.scrollTop = target;
      return;
    }
    if (page === reported.current) return;
    reported.current = page;
    const far = Math.abs(page - Math.round(el.scrollTop / step)) > AHEAD;
    el.scrollTo({ top: target, behavior: far ? "instant" : "smooth" });
  }, [page, step, ready]);

  const onScroll = () => {
    const el = scroller.current;
    if (!el || !ready) return;
    const now = clamp(Math.round(el.scrollTop / step), 0, count - 1);
    setShown(now);
    if (now !== reported.current) {
      reported.current = now;
      onPageChange(now);
    }
  };

  const turnTo = (target: number) => {
    const next = clamp(target, 0, count - 1);
    if (next !== page) onPageChange(next);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const moves: Record<string, number> = {
      ArrowDown: 1,
      ArrowRight: 1,
      PageDown: 1,
      " ": 1,
      ArrowUp: -1,
      ArrowLeft: -1,
      PageUp: -1,
    };
    if (e.key in moves) {
      e.preventDefault();
      // From `page`, not `shown`: a quick second press goes on from where the first is headed.
      turnTo(page + (e.shiftKey && e.key === " " ? -1 : moves[e.key]));
    } else if (e.key === "Home") {
      e.preventDefault();
      turnTo(0);
    } else if (e.key === "End") {
      e.preventDefault();
      turnTo(count - 1);
    }
  };

  return (
    <div className={`${s.viewer} ${className}`}>
      <div
        ref={scroller}
        className={s.scroller}
        onScroll={onScroll}
        onKeyDown={onKeyDown}
        tabIndex={0}
        role="region"
        aria-label={label}
      >
        {ready && (
          <div className={s.track} style={{ height: layout.pad * 2 + count * layout.slotH + (count - 1) * layout.gap }}>
            {ratios.map((ratio, i) => {
              const near = Math.abs(i - shown) <= AHEAD;
              const pw = Math.min(layout.availW, (layout.slotH - header) / ratio);
              const ph = pw * ratio;
              const top = (layout.slotH - ph - header) / 2;
              const left = (size.w - pw) / 2;
              const role = i === shown ? "open" : i === shown - 1 ? "prev" : i === shown + 1 ? "next" : "far";
              const isPicked = picked?.has(i) ?? false;
              return (
                <div
                  key={i}
                  className={s.slot}
                  style={{ top: layout.pad + i * layout.step, height: layout.slotH }}
                  data-role={role}
                >
                  {onTogglePick && (
                    <div className={s.pageHead} style={{ width: pw, top, left, height: header }} data-picked={isPicked}>
                      <span className={s.pageHeadName}>
                        {unit} {i + 1}
                      </span>
                      <label className={s.pick}>
                        <input
                          type="checkbox"
                          className={s.pickBox}
                          checked={isPicked}
                          onChange={() => onTogglePick(i)}
                          aria-label={`${pickLabel}: ${unit} ${i + 1}`}
                        />
                        {pw >= 240 && <span aria-hidden="true">{pickLabel}</span>}
                      </label>
                    </div>
                  )}
                  <div
                    className={s.page}
                    style={{ width: pw, height: ph, top: top + header, left }}
                    onClick={role === "open" ? undefined : () => turnTo(i)}
                    aria-current={role === "open" ? "page" : undefined}
                    aria-label={`${unit} ${i + 1} of ${count}`}
                  >
                    {near ? (
                      <PageSurface document={document} index={i} width={pw} />
                    ) : (
                      <span className={s.number}>{i + 1}</span>
                    )}
                    {/* With headers, the next page's own bar already names it. */}
                    {(role === "prev" || (role === "next" && !onTogglePick)) && (
                      <button type="button" className={s.peekLabel} tabIndex={-1} aria-hidden="true">
                        {role === "prev" ? "↑" : "↓"} {unit} {i + 1}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {count > 1 && <Rail page={shown} count={count} unit={unit} onSeek={turnTo} />}
    </div>
  );
}

/**
 * The bar down the right edge: where you are in the document. Drag or click
 * it to turn straight to a page. Keyboard readers turn pages in the scroller,
 * so the rail is hidden from assistive tech.
 */
function Rail({
  page,
  count,
  unit,
  onSeek,
}: {
  page: number;
  count: number;
  unit: string;
  onSeek: (page: number) => void;
}) {
  const [dragging, setDragging] = useState(false);
  const fraction = Math.max(1 / count, 0.06);
  const top = (page / (count - 1)) * (1 - fraction);

  const seek = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const at = (e.clientY - rect.top) / rect.height;
    onSeek(clamp(Math.floor(at * count), 0, count - 1));
  };

  return (
    <div
      className={s.rail}
      data-dragging={dragging}
      aria-hidden="true"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragging(true);
        seek(e);
      }}
      onPointerMove={(e) => dragging && seek(e)}
      onPointerUp={() => setDragging(false)}
      onPointerCancel={() => setDragging(false)}
    >
      <span className={s.railThumb} style={{ top: `${top * 100}%`, height: `${fraction * 100}%` }}>
        <span className={s.railTip}>
          {unit} {page + 1} / {count}
        </span>
      </span>
    </div>
  );
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
