"use client";

import dynamic from "next/dynamic";

/**
 * All four scenes are loaded on the client only and on demand — three.js never
 * enters the server render or the first payload.
 */
/** Every visualisation is the same height, so the frames line up page to page. */
export const VIZ_HEIGHT = 480;

/* The same expression `stageHeight()` in Frame.tsx computes, written out again
   rather than imported: importing it would pull three.js into the first
   payload, which is the whole reason this file exists. Keep the two in step. */
const STAGE_HEIGHT = `min(${VIZ_HEIGHT}px, max(300px, 86vw))`;

/**
 * What stands in the gap while a scene's chunk arrives: the frame, and nothing
 * inside it.
 *
 * It used to be the flat diagram from the brand sheet, which was a mistake. The
 * wait is short and unpredictable, so what a visitor saw was one drawing shown
 * for a moment and then swapped for a different one — which reads as a glitch,
 * not as a fallback. An empty frame of exactly the right size holds the layout
 * without ever claiming to be the picture.
 *
 * The flat diagram is still the right answer for a browser that will not run
 * WebGL at all; that case is a permanent state rather than a wait of half a
 * second, and it belongs inside the scene, not here.
 */
const Loading = function Loading() {
  return (
    <div
      aria-hidden="true"
      style={{
        border: "var(--rule-w) solid var(--rule)",
        minHeight: `calc(${STAGE_HEIGHT} + 42px)`,
      }}
    />
  );
};

/** The hero strip carries no frame chrome, so it gets a bare placeholder. */
export const FoundationViz = dynamic(() => import("./FoundationScene"), {
  ssr: false,
  loading: function LoadingStrip() {
    return (
      <div style={{ height: "var(--strip-height, clamp(230px, 32vw, 440px))" }} />
    );
  },
});

export const StrataViz = dynamic(() => import("./StrataScene"), {
  ssr: false,
  loading: Loading,
});

export const LatticeViz = dynamic(() => import("./LatticeScene"), {
  ssr: false,
  loading: Loading,
});

export const GraphViz = dynamic(() => import("./GraphScene"), {
  ssr: false,
  loading: Loading,
});

export const ConvergeViz = dynamic(() => import("./ConvergeScene"), {
  ssr: false,
  loading: Loading,
});
