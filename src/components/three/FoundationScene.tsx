"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Edges } from "@react-three/drei";
import type { Mesh } from "three";
import { Stage, PALETTE, FitWidth } from "./Frame";
import { useReducedMotion } from "@/lib/useReducedMotion";

/* -------------------------------------------------------------------------- *
 * The hero.
 *
 * A ground line, and nine explanations building upward off it. Every column
 * lays its palest block first and only reaches its dark top block once
 * everything under it is standing — the whole claim of the product, said once,
 * without a caption.
 *
 * Three things make it work:
 *
 * · The columns are spaced along the camera's screen-right vector, not along
 *   world X. Under an axonometric camera a long run of X also runs downhill,
 *   and the row has to read as a horizon.
 * · No block travels. Each one swells into the gap it belongs in and shrinks
 *   back out of it, so what you read is the order things arrive in and not nine
 *   columns of pieces sliding about. The stack still builds from the ground up
 *   — that is carried entirely by when each block appears, bottom first.
 * · All of them do the same thing, for the same length of time. Varying it per
 *   block was the mistake — it reads as a pile settling, not as a stack.
 * -------------------------------------------------------------------------- */

/** normalise(cross(up, camera)) for the camera below — level on screen. */
const RIGHT = [0.7475, 0, -0.6644] as const;
const ROW_ANGLE = Math.atan2(0.6644, 0.7475); // same direction, as a Y rotation

/* Fewer columns on a narrow screen. Keeping all nine would only shrink each
   one until the layers stopped being countable, which is the one thing this
   picture has to show. */
/* Taller than they were, and switching over at four widths rather than three.
 *
 * Two things had to change together. The strip has a fixed aspect once the
 * column count is chosen, so simply giving it more height added slack inside
 * it rather than a bigger picture — the stacks had to grow with it. And the
 * old breakpoints left the middle widths holding a three- or five-column
 * drawing in a box wide enough for far more, which stranded up to a third of
 * the strip as empty paper. Each row here is shaped to roughly the aspect of
 * the box it will be chosen for, so the drawing fills the strip at every
 * width instead of floating in the middle of it. Compared against `width`,
 * which is the strip's own measured width, not the viewport's. */
/* The phone row was [5, 8, 4]. Three columns is too few for a picture whose
   whole subject is a row of things being built: with one column's worth of
   blocks folded away at any moment, a third of the drawing was always missing,
   and at that size the two survivors read as towers rather than as a skyline.
   Four shorter columns cost about a fifth of the block size and buy back a
   picture that is standing most of the time — a column of six is fully up for
   twice as long in a cycle as a column of eight. */
const LAYOUTS = [
  { upTo: 420, columns: [4, 6, 3, 5] },
  { upTo: 560, columns: [4, 8, 5, 8, 4] },
  { upTo: 760, columns: [4, 8, 5, 9, 4, 7, 3] },
  { upTo: Infinity, columns: [5, 9, 4, 8, 11, 5, 9, 4, 7] },
];

const SPACING = 2.02;
const BLOCK = { w: 1.42, h: 0.44, d: 1.42 };
const STEP = 0.54;
const BASE_Y = 0.34;
const GROUND_OVERHANG = 3.2;

/** Cycles per second. Slow — the point is the order, not the motion. */
const SPEED = 0.062;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** No overshoot. A block that bounces as it arrives does not read as masonry. */
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/* The single thing that decides whether this looks built or dropped: one block
   per column may be arriving at a time. The gap between two blocks starting has
   to be longer than a block takes to appear, or the column materialises in one
   piece instead of stacking. */
const LAY_GAP = 0.06;
const LAY_TIME = 0.05;
const FOLD_START = 0.7;
const FOLD_GAP = 0.03;
const FOLD_TIME = 0.04;

/** Distance along the row, as a world position. */
function along(t: number): [number, number, number] {
  return [t * RIGHT[0], 0, t * RIGHT[2]];
}

function Block({
  offset,
  index,
  height,
  column,
  columnCount,
  animate,
}: {
  /** Distance along the row from its centre. */
  offset: number;
  /** 0 is the block resting on the ground. */
  index: number;
  height: number;
  column: number;
  columnCount: number;
  animate: boolean;
}) {
  const mesh = useRef<Mesh>(null);

  // Colour by distance from the top: the concept is dark, its foundations pale.
  // Past the end of the ramp the deepest layers alternate, so a long foundation
  // still reads as a count of layers rather than as one pale mass.
  const fromTop = height - 1 - index;
  const colour =
    fromTop < PALETTE.depth.length
      ? PALETTE.depth[fromTop]
      : PALETTE.depth[fromTop % 2 === 0 ? 4 : 3];

  const [x, , z] = along(offset);
  const y = BASE_Y + index * STEP;

  const timing = useMemo(
    () => ({
      // Each block waits for the one under it to have finished arriving.
      rise: index * LAY_GAP,
      // The column folds away top-first, the reverse of the way it went up.
      sink: FOLD_START + (height - 1 - index) * FOLD_GAP,
      // Phases are spread over the whole cycle rather than by a fixed step, so
      // a three-column layout never has all three of them cleared away at once.
      offset: column / columnCount,
    }),
    [index, height, column, columnCount],
  );

  useFrame((state) => {
    const m = mesh.current;
    if (!m) return;

    let present = 1;
    if (animate) {
      const p = (state.clock.elapsedTime * SPEED + timing.offset) % 1;
      const up = easeOut(clamp01((p - timing.rise) / LAY_TIME));
      const down = easeOut(clamp01((p - timing.sink) / FOLD_TIME));
      present = clamp01(up - down);
    }

    // Arrives in place. Scaling about its own centre keeps every face inside
    // the slot the finished block occupies, so nothing ever overlaps the block
    // underneath and there are no shared faces for the depth buffer to fight
    // over — which is what the travelling version had to be hidden to avoid.
    m.scale.setScalar(present);

    // A zero scale collapses the box to a degenerate matrix; skip drawing it.
    m.visible = present > 0.01;
  });

  return (
    <mesh ref={mesh} position={[x, y, z]} rotation={[0, ROW_ANGLE, 0]}>
      <boxGeometry args={[BLOCK.w, BLOCK.h, BLOCK.d]} />
      <meshLambertMaterial color={colour} />
      <Edges threshold={15} color={PALETTE.ink} />
    </mesh>
  );
}

/**
 * The ground: the same accent rule the brand sheet puts under the stack, with
 * an opaque paper-coloured mass beneath it doing the hiding.
 */
function Ground({ rowLength }: { rowLength: number }) {
  return (
    <group rotation={[0, ROW_ANGLE, 0]}>
      <mesh position={[0, 0.05, 0]}>
        <boxGeometry args={[rowLength + GROUND_OVERHANG, 0.1, 2.0]} />
        <meshLambertMaterial color={PALETTE.ground} />
      </mesh>
      {/* toneMapped={false} or the renderer's filmic curve turns the paper
          colour into a visible grey slab instead of nothing at all. */}
      <mesh position={[0, -3.05, 0]}>
        <boxGeometry args={[rowLength + 12, 6, 12]} />
        <meshBasicMaterial color={PALETTE.paper} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Field({ animate, columns }: { animate: boolean; columns: number[] }) {
  const rowLength = (columns.length - 1) * SPACING;
  const tallest = Math.max(...columns);
  // Centre the composition on its own height rather than on the ground line.
  const centreY = (BASE_Y + (tallest - 1) * STEP + BLOCK.h) / 2;

  return (
    <>
      <FitWidth
        /* Only enough side padding to keep the plank's ends off the edge. It
           was 1.6, which spent about a tenth of the drawing's scale on air
           nobody sees. */
        worldWidth={rowLength + GROUND_OVERHANG + 0.6}
        worldHeight={centreY * 2 + 0.8}
        maxZoom={92}
      />
      <group position={[0, -centreY, 0]}>
        <Ground rowLength={rowLength} />
        {columns.map((blocks, c) => {
          const offset = c * SPACING - rowLength / 2;
          return Array.from({ length: blocks }, (_, i) => (
            <Block
              key={`${c}-${i}`}
              offset={offset}
              index={i}
              height={blocks}
              column={c}
              columnCount={columns.length}
              animate={animate}
            />
          ));
        })}
      </group>
    </>
  );
}

export default function FoundationScene({
  /* Set by Hero.module.css, which is the only thing that can see the viewport.
     The literal is the fallback for any other host. */
  height = "var(--strip-height, clamp(230px, 32vw, 440px))",
}: {
  height?: number | string;
}) {
  const reduced = useReducedMotion();
  const host = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  // Measured on the wrapper in CSS pixels. Asking the renderer for its own size
  // gives device pixels on a retina screen, which picks the wrong layout.
  useLayoutEffect(() => {
    const el = host.current;
    if (!el) return;
    const measure = () => setWidth(Math.round(el.getBoundingClientRect().width));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const columns = LAYOUTS.find((l) => width <= l.upTo)!.columns;

  return (
    <div
      ref={host}
      style={{ position: "relative", width: "100%", height }}
      aria-hidden="true"
    >
      {width > 0 && (
        <Stage cameraPosition={[7.5, 4.4, 9]}>
          <Field animate={!reduced} columns={columns} />
        </Stage>
      )}
    </div>
  );
}
