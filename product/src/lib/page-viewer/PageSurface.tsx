"use client";

import { useEffect, useRef, useState } from "react";
import { RenderAborted, type PagedDocument } from "./types";
import s from "./PageViewer.module.css";

/** Renders are redone only when the width moves past one of these steps. */
const WIDTH_STEP = 32;

/**
 * One page, drawn by its document into a box sized by the parent. It is drawn
 * at a stepped width and scaled to fit, so small resizes don't redraw it; the
 * old drawing stays up until a new one is ready, so resizing never flashes.
 */
export function PageSurface({
  document,
  index,
  width,
  className = "",
}: {
  document: PagedDocument;
  index: number;
  /** The box's CSS width, which sets the render resolution. */
  width: number;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const renderWidth = Math.max(WIDTH_STEP, Math.ceil(width / WIDTH_STEP) * WIDTH_STEP);
  const { width: w, height: h } = document.pageSize(index);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const controller = new AbortController();
    document.render(index, el, renderWidth, controller.signal).then(
      () => setState("ready"),
      (error: unknown) => {
        if (!(error instanceof RenderAborted)) setState("error");
      },
    );
    return () => controller.abort();
  }, [document, index, renderWidth]);

  return (
    <div className={`${s.surface} ${className}`} data-state={state}>
      <div
        ref={box}
        className={s.drawing}
        style={{
          width: renderWidth,
          height: (renderWidth * h) / w,
          transform: `scale(${width / renderWidth})`,
        }}
      />
      {state === "error" && <span className={s.surfaceNote}>Couldn’t draw this page</span>}
    </div>
  );
}
