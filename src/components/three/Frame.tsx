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
  children,
}: {
  title: string;
  hint?: string;
  height?: number;
  steps?: readonly string[];
  activeStep?: number;
  onStep?: (i: number) => void;
  children: ReactNode;
}) {
  return (
    <figure className={s.frame} style={{ margin: 0 }}>
      <figcaption className={s.bar}>
        <span className={s.barTitle}>{title}</span>
        {hint && <span className={s.barHint}>{hint}</span>}
      </figcaption>

      <div className={s.stage} style={{ height }}>
        {children}
      </div>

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
      {size && size.w > 0 && size.h > 0 && (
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
};

export const fallbackClass = {
  wrap: s.fallback,
  row: s.fallbackRow,
  cell: s.fallbackCell,
};
