"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Edges, Html } from "@react-three/drei";
import { Color, type Group, type Mesh, type MeshLambertMaterial } from "three";
import {
  Frame,
  FitWidth,
  NARROW,
  Stage,
  PALETTE,
  footClass,
  labelClass,
  useSway,
} from "./Frame";
import type { Content } from "@/lib/content/en";
import { useReducedMotion } from "@/lib/useReducedMotion";

/* -------------------------------------------------------------------------- *
 * Three kinds of material, one treatment.
 *
 * Slides, a bare subject name and a specification all arrive shaped differently
 * and all leave as the same ordered stack of concepts. The gate in the middle is
 * the only thing that happens to them.
 * -------------------------------------------------------------------------- */

const COUNT = 18;
const ROWS = [6, 5, 4, 3] as const; // sums to 18

/* Geometry only — the three source LABELS arrive with the copy, in this order. */
const SOURCES = [
  { z: -2.6, labelY: 1.95, scale: [1.05, 0.06, 0.72] as const, tint: "#b9b6b4" },
  { z: 0, labelY: 1.15, scale: [0.42, 0.42, 0.42] as const, tint: "#8f8c8a" },
  { z: 2.6, labelY: 0.35, scale: [0.52, 0.86, 0.52] as const, tint: "#6e6b6a" },
] as const;

function rand(seed: number) {
  const x = Math.sin(seed * 73.13 + 19.7) * 51234.1234;
  return x - Math.floor(x);
}

function slotFor(i: number): { pos: [number, number, number]; tier: number } {
  let acc = 0;
  for (let r = 0; r < ROWS.length; r++) {
    if (i < acc + ROWS[r]) {
      const inRow = i - acc;
      const size = ROWS[r];
      return {
        // Rows are laid bottom-first, so the widest foundation is underneath.
        pos: [3.15, -1.55 + r * 0.62, (inRow - (size - 1) / 2) * 0.72],
        tier: ROWS.length - 1 - r,
      };
    }
    acc += ROWS[r];
  }
  return { pos: [3.15, 0, 0], tier: 0 };
}

/* The composition is not symmetric about the world origin — the source labels
   hang off at x = -4.6 while the finished stack only reaches x = 3.15 — so
   centred on the origin it sat 82px left of the middle of its frame, with
   twice as much empty paper on the right as on the left.

   The correction runs along the camera's screen-right vector rather than along
   world X. Under this camera (position [7.5, 4.6, 9]) screen-right is
   normalise(cross(up, camera)) = (0.7683, 0, -0.6402); shifting along world X
   instead would also drag the whole scene down the screen, which is the bug
   the tier labels in GraphScene had. 1.42 world units at zoom 58 is the 82px. */
const RIGHT = [0.7683, 0, -0.6402] as const;
const CENTRING = 1.42;

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function Piece({ index, speed }: { index: number; speed: number }) {
  const mesh = useRef<Mesh>(null);
  const source = SOURCES[index % SOURCES.length];
  const slot = useMemo(() => slotFor(index), [index]);
  const phase = useRef((index / COUNT + rand(index) * 0.02) % 1);

  const tint = useMemo(() => new Color(source.tint), [source.tint]);
  const settled = useMemo(
    () => new Color(PALETTE.depth[slot.tier] ?? PALETTE.depth[3]),
    [slot.tier],
  );
  const work = useMemo(() => new Color(), []);

  const startY = useMemo(() => (rand(index + 5) - 0.5) * 2.2 + 0.2, [index]);
  const startZ = useMemo(() => source.z + (rand(index + 9) - 0.5) * 0.9, [index, source.z]);

  useFrame((_, delta) => {
    const m = mesh.current;
    if (!m) return;

    phase.current = (phase.current + delta * speed) % 1;
    const p = phase.current;

    // 0 → 0.62 travel, 0.62 → 1 settled in the stack, so at any moment most of
    // the material has already been placed rather than being in mid-air.
    const travel = Math.min(1, p / 0.62);
    const t = easeInOut(travel);

    // The gate sits at x = 0; the change of form happens across it.
    const form = Math.min(1, Math.max(0, (t - 0.42) / 0.22));

    m.position.x = lerp(-4.3, slot.pos[0], t);
    m.position.y = lerp(startY, slot.pos[1], t);
    m.position.z = lerp(startZ, slot.pos[2], t);

    m.scale.x = lerp(source.scale[0], 0.6, form);
    m.scale.y = lerp(source.scale[1], 0.4, form);
    m.scale.z = lerp(source.scale[2], 0.6, form);

    m.rotation.y = lerp((rand(index + 3) - 0.5) * 2.4, 0, form);
    m.rotation.z = lerp((rand(index + 7) - 0.5) * 0.5, 0, form);

    work.copy(tint).lerp(settled, form);
    const mat = m.material as MeshLambertMaterial;
    mat.color.copy(work);

    // Fade in on entry and out on the reset, so the loop has no visible seam.
    const fade = Math.min(1, p / 0.06) * Math.min(1, (1 - p) / 0.06);
    mat.opacity = 0.15 + fade * 0.85;
  });

  return (
    <mesh ref={mesh}>
      <boxGeometry args={[1, 1, 1]} />
      <meshLambertMaterial color={source.tint} transparent opacity={1} />
      <Edges threshold={15} color={PALETTE.ink} />
    </mesh>
  );
}

function Gate({ label, narrow }: { label: string; narrow: boolean }) {
  return (
    <group position={[0, 0.1, 0]}>
      <mesh>
        <boxGeometry args={[0.07, 4.6, 5.4]} />
        <meshLambertMaterial color={PALETTE.accent} transparent opacity={0.16} />
      </mesh>
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.09, 4.6, 0.09]} />
        <meshLambertMaterial color={PALETTE.accent} />
      </mesh>
      {/* The one label that stays on a phone: it is short, it is centred, and
          without it the gate is an unexplained blue plane. */}
      <Html position={[0, 2.65, 0]} center zIndexRange={[10, 0]}>
        <span className={narrow ? labelClass.small.accent : labelClass.accent}>
          {label}
        </span>
      </Html>
    </group>
  );
}

/* The world box the drawing occupies: material entering at x = -4.6, the gate
   at 0, the finished stack out to 3.45, and 5.2 of depth across the three
   source lanes, which under this camera leans into the horizontal too. Where
   the source labels are drawn as well the box is widened to hold them. */
const WORLD = { width: 9.8, height: 7.0 } as const;

/* Even without the source labels the run is not symmetric about the origin —
   material enters at x = -4.6 and the finished stack only reaches 3.45 — so
   left alone it sits about a fifth of the frame left of centre. Same fix as
   CENTRING above, measured for the drawing rather than for the labels. */
const NARROW_CENTRING = 0.75;

function Flow({
  speed,
  copy,
  narrow,
}: {
  speed: number;
  copy: Content["viz"]["converge"];
  narrow: boolean;
}) {
  const group = useRef<Group>(null);
  useSway(group, { amount: 0.28 });

  return (
    <group
      ref={group}
      /* Two different corrections: the labels hang a long way off the left, so
         a drawing without them needs a much smaller nudge than one with. */
      position={[
        (narrow ? NARROW_CENTRING : CENTRING) * RIGHT[0],
        -0.25,
        (narrow ? NARROW_CENTRING : CENTRING) * RIGHT[2],
      ]}
    >
      <Gate label={copy.gate} narrow={narrow} />

      {/* The names of the three kinds of material, and of what leaves. They
          are set in fixed pixels, so a phone-width canvas cannot hold them
          beside a model that already spans the frame — they were being drawn
          off both edges at once. There they are said in the caption under the
          stage instead; see the `foot` below. */}
      {!narrow && (
        <>
          {SOURCES.map((src, i) => (
            <Html key={i} position={[-4.6, src.labelY, src.z]} center zIndexRange={[10, 0]}>
              <span className={labelClass.base}>{copy.sources[i] ?? ""}</span>
            </Html>
          ))}

          <Html position={[3.15, 2.0, 0]} center zIndexRange={[10, 0]}>
            <span className={labelClass.base}>{copy.output}</span>
          </Html>
        </>
      )}

      {Array.from({ length: COUNT }, (_, i) => (
        <Piece key={i} index={i} speed={speed} />
      ))}
    </group>
  );
}

/**
 * The scene, sized for the frame it actually got.
 *
 * `narrow` is decided once, outside the canvas, and handed in — the caption
 * under the stage and the labels inside it are two halves of one choice, and
 * measuring the canvas separately would let them disagree over the 4px the
 * frame's borders take, in which window the source names would vanish from
 * both places at once.
 */
function Scene({
  speed,
  copy,
  narrow,
}: {
  speed: number;
  copy: Content["viz"]["converge"];
  narrow: boolean;
}) {
  return (
    <>
      <FitWidth
        /* Wide enough for the source labels where they are drawn. */
        worldWidth={narrow ? WORLD.width : WORLD.width + 4.2}
        worldHeight={WORLD.height}
        maxZoom={58}
      />
      <Flow speed={speed} copy={copy} narrow={narrow} />
    </>
  );
}

export default function ConvergeScene({
  viz,
  height = 460,
}: {
  viz: Content["viz"];
  height?: number;
}) {
  const reduced = useReducedMotion();
  const [narrow, setNarrow] = useState(false);
  const frame = useRef<HTMLDivElement>(null);

  /* The caption belongs to the frame rather than to the canvas, so the decision
     has to be made out here too. Measured on the wrapper rather than read from
     a media query: what governs is the width of THIS frame, which on a page
     that puts a diagram in a column is not the width of the window. */
  useLayoutEffect(() => {
    const el = frame.current;
    if (!el) return;
    const measure = () => setNarrow(el.getBoundingClientRect().width < NARROW);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const copy = viz.converge;

  return (
    <div ref={frame}>
      <Frame
        title={copy.title}
        hint={viz.dragHint}
        height={height}
        foot={
          narrow ? (
            <>
              <span className={footClass.strong}>{copy.sources.join(" · ")}</span>
              <span className={footClass.arrow}>→</span>
              <span className={footClass.strong}>{copy.gate}</span>
              <span className={footClass.arrow}>→</span>
              <span className={footClass.strong}>{copy.output}</span>
            </>
          ) : undefined
        }
      >
        <Stage zoom={58} cameraPosition={[7.5, 4.6, 9]}>
          <Scene speed={reduced ? 0 : 0.085} copy={copy} narrow={narrow} />
        </Stage>
      </Frame>
    </div>
  );
}
