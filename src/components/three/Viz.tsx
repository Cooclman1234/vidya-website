"use client";

import dynamic from "next/dynamic";
import {
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";

/**
 * All five scenes are loaded on the client only and on demand — three.js never
 * enters the server render or the first payload.
 *
 * "On demand" used to mean "as soon as the component mounts", which for a scene
 * in the hero is the same thing as immediately: the 238KB chunk was being
 * fetched and evaluated while the browser was still hydrating the page, so the
 * one piece of the site nobody is waiting for was competing with the parts they
 * are. Each scene is now gated — see `defer` below.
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
const LoadingStrip = function LoadingStrip() {
  return (
    <div style={{ height: "var(--strip-height, clamp(230px, 32vw, 440px))" }} />
  );
};

/**
 * When a scene is allowed to start loading.
 *
 * · `near` — once it is within a screen or so of the viewport. A diagram
 *   further down a page costs a visitor who never reaches it nothing at all,
 *   and the margin is wide enough that anyone scrolling towards it finds it
 *   already there.
 * · `idle` — as soon as the browser has nothing better to do. For the hero,
 *   which is in view from the start: it cannot be deferred until it is needed,
 *   but it can wait its turn behind hydration.
 */
type When = "near" | "idle";

/** How far ahead of the viewport a `near` scene starts loading. */
const ROOT_MARGIN = "600px";

function useReady(when: When) {
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el || ready) return;

    let cancelled = false;
    let idleHandle: number | undefined;
    const go = () => {
      if (!cancelled) setReady(true);
    };

    /* Behind hydration, but not behind everything: without the timeout an
       always-busy page could put this off indefinitely. */
    const whenIdle = () => {
      const idle = window.requestIdleCallback;
      if (typeof idle === "function") idleHandle = idle(go, { timeout: 1500 });
      else idleHandle = window.setTimeout(go, 200);
    };

    if (when === "idle") {
      whenIdle();
      return () => {
        cancelled = true;
      };
    }

    /* Whether the element is inside the viewport plus the margin, measured
       rather than observed.

       An IntersectionObserver on its own is not enough, because it does not
       fire while the document is hidden — a page opened in a background tab,
       or restored into one, would sit on empty frames until it was brought to
       the front AND scrolled. Stage has the same note for the same reason.
       So the geometry is also checked directly: once on mount, which covers
       everything already on or near the first screen whether or not anyone is
       looking, and again whenever the page comes back into view. */
    const margin = Number.parseInt(ROOT_MARGIN, 10);
    const check = () => {
      const box = el.getBoundingClientRect();
      // A zero box means layout has not happened yet; the observer will do it.
      if (box.width === 0 && box.height === 0) return false;
      if (box.top < window.innerHeight + margin && box.bottom > -margin) {
        go();
        return true;
      }
      return false;
    };

    if (check()) return;

    const onVisible = () => {
      if (document.visibilityState === "visible") check();
    };
    document.addEventListener("visibilitychange", onVisible);

    // No IntersectionObserver: load rather than never show the picture.
    if (typeof IntersectionObserver === "undefined") {
      go();
      return () => {
        cancelled = true;
        document.removeEventListener("visibilitychange", onVisible);
      };
    }

    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        io.disconnect();
        go();
      },
      { rootMargin: ROOT_MARGIN },
    );
    io.observe(el);

    return () => {
      cancelled = true;
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisible);
      if (idleHandle !== undefined) window.clearTimeout(idleHandle);
    };
  }, [when, ready]);

  return { host, ready };
}

/**
 * Wraps a scene so its chunk is not even requested until `when` says so.
 *
 * The gate is a plain conditional. A React element is inert until it is
 * rendered, so not rendering `<Scene/>` is enough to keep `import()` from
 * running — no separate loader to keep in step with the component.
 */
function defer<P extends object>(
  load: () => Promise<{ default: ComponentType<P> }>,
  placeholder: () => ReactNode,
  when: When,
) {
  const Scene = dynamic(load, { ssr: false, loading: placeholder });

  return function Deferred(props: P) {
    const { host, ready } = useReady(when);
    return <div ref={host}>{ready ? <Scene {...props} /> : placeholder()}</div>;
  };
}

export const FoundationViz = defer(
  () => import("./FoundationScene"),
  LoadingStrip,
  "idle",
);

export const StrataViz = defer(() => import("./StrataScene"), Loading, "near");

export const LatticeViz = defer(() => import("./LatticeScene"), Loading, "near");

export const GraphViz = defer(() => import("./GraphScene"), Loading, "near");

export const ConvergeViz = defer(
  () => import("./ConvergeScene"),
  Loading,
  "near",
);
