"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import type { Group } from "three";
import s from "./Frame.module.css";

export const PALETTE = {
  paper: "#f3f2f2",
  ink: "#201e1d",
  accent: "#1f3ce0",
  ground: "#a8a5a4",
  depth: ["#141c4d", "#1f3ce0", "#5b73ef", "#a3b2f7", "#c9d2fb"],
} as const;

/**
 * How tall a stage of a given nominal height actually is.
 *
 * The nominal height is the one the desktop layout was drawn for. A phone gets
 * the same number of pixels of height against a third of the width, which is
 * what turned every frame on a 375px screen into a portrait box with a small
 * drawing marooned in the middle of it. Capping the height against the viewport
 * keeps a frame roughly as wide as it is tall wherever the column is narrow,
 * and leaves every width above about 560px exactly as it was.
 *
 * Duplicated as a literal in Viz.tsx, deliberately: importing it from here
 * would pull three.js into the first payload, which is the one thing that file
 * exists to prevent.
 */
export const stageHeight = (height: number) =>
  `min(${height}px, max(300px, 86vw))`;

/**
 * The chrome around every 3D visualisation: a ruled frame with a title bar and
 * optional step controls, so a canvas sits in the page like any other block of
 * the system rather than floating in it.
 */
export function Frame({
  title,
  hint,
  height = 460,
  steps,
  activeStep,
  onStep,
  foot,
  children,
}: {
  title: string;
  hint?: string;
  height?: number;
  steps?: readonly string[];
  activeStep?: number;
  onStep?: (i: number) => void;
  /**
   * A line of text under the stage. Where a scene has labels that cannot fit
   * beside the model on a phone, they are said here instead of being drawn
   * half off the edge of the canvas.
   */
  foot?: ReactNode;
  children: ReactNode;
}) {
  return (
    <figure className={s.frame} style={{ margin: 0 }}>
      <figcaption className={s.bar}>
        <span className={s.barTitle}>{title}</span>
        {hint && <span className={s.barHint}>{hint}</span>}
      </figcaption>

      <div className={s.stage} style={{ height: stageHeight(height) }}>
        {children}
      </div>

      {foot && <div className={s.foot}>{foot}</div>}

      {steps && steps.length > 0 && (
        <div className={s.footBar}>
          {steps.map((label, i) => (
            <button
              key={label}
              type="button"
              className={`${s.step} ${activeStep === i ? s.stepActive : ""}`}
              aria-pressed={activeStep === undefined || activeStep < 0 ? undefined : activeStep === i}
              onClick={() => onStep?.(i)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </figure>
  );
}

/**
 * How long to wait before each re-probe for a WebGL context, in milliseconds.
 *
 * The first probe is immediate; the rest exist for the one failure that is not
 * permanent. A browser will only hand out a limited number of live WebGL
 * contexts (Safari is the strictest, and a phone stricter still), and react-
 * three-fiber does not release the one it holds until half a second after the
 * canvas unmounts. Two or three quick navigations between pages that each carry
 * a hero strip and a diagram can therefore run the budget out for a moment. A
 * second look shortly afterwards finds it free again.
 */
const PROBE_DELAYS = [0, 600, 1600];

/** Whether a context can be had right now, without keeping it. */
function canGetContext() {
  try {
    const probe = document.createElement("canvas");
    const gl = (probe.getContext("webgl2") ??
      probe.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return false;
    // Hand it straight back: on a browser that is already at its limit, a probe
    // that kept its context would be the thing that denied the real one.
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/**
 * Whether this browser will actually give us a WebGL context.
 *
 * Asked before a canvas is mounted rather than found out afterwards. THREE's
 * renderer throws outright when the context cannot be created, and because
 * react-three-fiber builds it inside an un-awaited async call the throw lands
 * as an unhandled rejection: nothing catches it, no error boundary sees it, the
 * frame is silently empty, and the only trace is a report in the error tracker.
 * A browser with WebGL switched off or blocklisted, a GPU that has fallen over,
 * a device out of memory, and a page that has momentarily used up its context
 * budget all arrive the same way.
 *
 * `null` while the answer is not known yet, which is the first render only.
 */
function useWebGL() {
  const [ok, setOk] = useState<boolean | null>(null);

  useEffect(() => {
    // Asked once. A `false` is as settled an answer as a `true`: re-probing on
    // every render would put the page in a loop of failing probes.
    if (ok !== null) return;

    let cancelled = false;
    let attempt = 0;
    let timer: number | undefined;

    const probe = () => {
      if (cancelled) return;
      if (canGetContext()) {
        setOk(true);
        return;
      }
      attempt += 1;
      if (attempt < PROBE_DELAYS.length) {
        timer = window.setTimeout(probe, PROBE_DELAYS[attempt]);
      } else {
        setOk(false);
      }
    };

    probe();
    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [ok]);

  return ok;
}

/**
 * Orthographic canvas. No perspective distortion — the visualisations read as
 * axonometric drawings, which is the same drawing convention as the rest of the
 * page: flat planes, honest edges, no vanishing point.
 *
 * The canvas is given its size in pixels from a ResizeObserver we own rather
 * than left to measure itself. Inside a grid track the library's own first
 * measurement can land before layout and strand the canvas at its 300x150
 * default, which shows up as an empty frame.
 */
export function Stage({
  zoom = 46,
  cameraPosition = [7.5, 6, 9],
  children,
}: {
  zoom?: number;
  /** Lower the middle value for a flatter view, where stacked tiers separate. */
  cameraPosition?: [number, number, number];
  children: ReactNode;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const webgl = useWebGL();

  useLayoutEffect(() => {
    const el = host.current;
    if (!el) return;

    const measure = () => {
      const r = el.getBoundingClientRect();
      setSize((prev) => {
        const w = Math.round(r.width);
        const h = Math.round(r.height);
        if (prev && prev.w === w && prev.h === h) return prev;
        return { w, h };
      });
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* The measurement above sizes the box we hand the canvas; it does not size
     the canvas. `<Canvas>` measures itself, and it only ever learns its size
     from a ResizeObserver callback — which a document that has been given no
     rendering opportunity never receives. A tab opened in the background, or
     any client-side navigation into a page while the tab is not the visible
     one, therefore reaches the setup step with a measurement of zero; the
     setup is gated on that being non-zero, so the scene is never built at all
     and the frame stays empty behind a bare 300x150 canvas. Only a reload
     while the tab is in front recovers it.

     The same measurement is also re-taken, undebounced, on a window resize.
     So one synthetic resize — once we have a real box of our own to be
     measured, and again whenever the page comes back into view — is enough to
     get the scene built. */
  useEffect(() => {
    if (!size) return;
    const nudge = () => window.dispatchEvent(new Event("resize"));
    nudge();
    document.addEventListener("visibilitychange", nudge);
    return () => document.removeEventListener("visibilitychange", nudge);
  }, [size]);

  return (
    <div ref={host} style={{ position: "absolute", inset: 0 }}>
      {webgl && size && size.w > 0 && size.h > 0 && (
        <Canvas
          orthographic
          camera={{ position: cameraPosition, zoom, near: -100, far: 200 }}
          dpr={[1, 2]}
          gl={{ antialias: true, alpha: true }}
          style={{ width: size.w, height: size.h, background: "transparent" }}
        >
          <ambientLight intensity={2.1} />
          <directionalLight position={[6, 10, 6]} intensity={1.5} />
          <directionalLight position={[-8, 4, -6]} intensity={0.55} />
          {children}
        </Canvas>
      )}
    </div>
  );
}

/**
 * Frame-rate independent easing. `min(1, delta * k)` is the usual shorthand and
 * it is wrong twice over: it moves further per second on a fast display than a
 * slow one, and it snaps to the target outright whenever a frame runs long —
 * which is exactly what a scroll or a route change hands you. This is the same
 * curve at any frame rate, so the motion under the pointer stays even.
 */
export const ease = (k: number, delta: number) => 1 - Math.exp(-k * delta);

/** True while the pointer is actually over this canvas. */
function useOverCanvas() {
  const gl = useThree((state) => state.gl);
  const over = useRef(false);

  useEffect(() => {
    const el = gl.domElement;
    const enter = () => {
      over.current = true;
    };
    const leave = () => {
      over.current = false;
    };
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    // A pointer that leaves through a scroll or a tab switch never fires
    // pointerleave, and the model would stay parked at that last angle.
    window.addEventListener("blur", leave);
    return () => {
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
      window.removeEventListener("blur", leave);
    };
  }, [gl]);

  return over;
}

/**
 * The turn-with-the-pointer motion shared by every scene.
 *
 * Two things it does that the scenes used to get wrong. It only follows the
 * pointer while the pointer is over the canvas — otherwise a model holds
 * whatever angle the cursor last happened to imply, including one set by a
 * pointer that was only passing over on its way down the page. And when the
 * pointer leaves it returns to square, so a scene is always found facing front.
 */
export function useSway(
  group: RefObject<Group | null>,
  { amount = 0.34, spin = false, spinRate = 0.14 }: {
    amount?: number;
    spin?: boolean;
    spinRate?: number;
  } = {},
) {
  const over = useOverCanvas();

  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;

    if (spin) {
      g.rotation.y += delta * spinRate;
      return;
    }

    const target = over.current ? state.pointer.x * amount : 0;
    g.rotation.y += (target - g.rotation.y) * ease(3.5, delta);
  });
}

/**
 * The hover cursor for clickable geometry. Set on the canvas rather than on
 * <body>, so a scene that unmounts mid-hover — a route change out of the page,
 * say — cannot leave the whole document stuck showing a pointer.
 */
export function useHoverCursor() {
  const gl = useThree((state) => state.gl);

  useEffect(() => {
    const el = gl.domElement;
    return () => {
      el.style.cursor = "";
    };
  }, [gl]);

  return useCallback(
    (on: boolean) => {
      gl.domElement.style.cursor = on ? "pointer" : "";
    },
    [gl],
  );
}

/**
 * The canvas's own width, in CSS pixels.
 *
 * `state.size` is the element box, not the drawing buffer, so this is the same
 * number a media query would see — which is what a scene needs in order to
 * decide whether there is room beside the model for a column of labels.
 */
export function useCanvasWidth() {
  return useThree((state) => state.size.width);
}

/**
 * Below this a frame has no room beside the model for a column of labels.
 *
 * Set by the tightest of the four scenes, the prerequisite graph: its axis sits
 * 3.2 world units left of centre — about 140px at the zoom it is drawn at — and
 * its longest tier name is another 142px wide, so the axis needs 283px of
 * half-frame before its first word starts going off the edge. Everything else
 * clears that comfortably; one threshold for all four keeps the diagrams
 * changing over together rather than one at a time down the width.
 */
export const NARROW = 580;

/**
 * Keeps a given span of world units inside the canvas, whatever its size.
 * Without it a composition has to be zoomed for the smallest box it will ever
 * meet, and then looks lost in every box larger than that. Pass `worldHeight`
 * as well and the tighter of the two constraints wins, so nothing is ever
 * clipped off the top of a short frame.
 */
export function FitWidth({
  worldWidth,
  worldHeight,
  maxZoom = 220,
}: {
  worldWidth: number;
  worldHeight?: number;
  maxZoom?: number;
}) {
  const camera = useThree((state) => state.camera);
  const width = useThree((state) => state.size.width);
  const height = useThree((state) => state.size.height);

  useLayoutEffect(() => {
    const byWidth = width / worldWidth;
    const byHeight = worldHeight ? height / worldHeight : Infinity;
    camera.zoom = Math.min(maxZoom, byWidth, byHeight);
    camera.updateProjectionMatrix();
  }, [camera, width, height, worldWidth, worldHeight, maxZoom]);

  return null;
}

export const labelClass = {
  base: s.label,
  accent: `${s.label} ${s.labelAccent}`,
  ghost: `${s.label} ${s.labelGhost}`,
  /** The same three, set smaller for a phone-width canvas. */
  small: {
    base: `${s.label} ${s.labelSmall}`,
    accent: `${s.label} ${s.labelAccent} ${s.labelSmall}`,
    ghost: `${s.label} ${s.labelGhost} ${s.labelSmall}`,
  },
};

export const footClass = {
  strong: s.footStrong,
  arrow: s.footArrow,
};

export const fallbackClass = {
  wrap: s.fallback,
  row: s.fallbackRow,
  cell: s.fallbackCell,
};
