"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Edges, Html } from "@react-three/drei";
import { Color, type Group, type Mesh, type MeshLambertMaterial } from "three";
import { Frame, FitWidth, NARROW, Stage, PALETTE, labelClass, useCanvasWidth, useSway } from "./Frame";
import type { Content } from "@/lib/content/en";
import { useReducedMotion } from "@/lib/useReducedMotion";

/* -------------------------------------------------------------------------- *
 * One set of blocks, four arrangements.
 *
 * The same twenty-four pieces of material are re-formed at every stage: a pile
 * of pages, a flat inventory, a sorted stack, and finally one shaft opened
 * straight down through it. Nothing is added between stages — which is exactly
 * the claim the product makes.
 * -------------------------------------------------------------------------- */

const COUNT = 24;
const PYRAMID = [8, 7, 5, 3, 1] as const; // bottom row first — sums to 24
const SHAFT = [4, 11, 17, 21, 23]; // one block per layer, bottom to top

/* Where the opened path stands, and where the rest of the stack goes to make
   room for it. Both are measured along the camera's screen-right vector.
   
   That is the whole point: screen-right is the one direction that shifts
   something sideways without shifting it up or down, so every pulled-out block
   stays exactly level with the layer it was lifted from — which is the thing
   the picture has to say. Pulling them forward in z instead, as this first
   did, drags the column down and to the left (screen-up has a -0.35 component
   in z), and it ends up sagging into the bottom corner of the frame.

   The two offsets are opposite so the pair stays centred in the frame, and
   they are part of each block's lerped target, so the stack slides aside
   rather than jumping when the stage changes. */
const RIGHT = [0.7683, 0, -0.6402] as const; // for the camera at [7.5, 6, 9]
const SHAFT_OUT = 1.7; // the opened path, to the right
const STACK_ASIDE = -1.1; // the stack it came out of, to the left

type Target = {
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  colour: string;
  opacity: number;
};

/** Deterministic noise, so the "pile" is the same pile on every render. */
function rand(seed: number) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/* The unsorted pile on stage 01.
 *
 * Drawing 24 sheets at independent random positions put three pairs through
 * each other — two of them near enough to coplanar that one sheet sat visibly
 * inside another. The sheets are 0.07 thick and about 1.24 across, so any two
 * whose footprints overlap have to be further apart in Y than that thickness
 * or they intersect.
 *
 * So candidates are drawn from the same deterministic stream and simply
 * rejected until one clears everything already placed. It keeps the scattered,
 * un-arranged look — this is meant to be a heap — while making an intersection
 * impossible rather than unlikely. Twenty attempts is comfortably enough; the
 * fallback is only there so the loop cannot run away.
 */
const SHEET_ACROSS = 1.24; // circumscribed diameter of the 0.98 x 0.7 sheet
const SHEET_CLEAR = 0.16; // air needed in Y when two footprints do overlap

const PILE = (() => {
  const placed: { x: number; y: number; z: number; rx: number; ry: number; rz: number }[] = [];
  let seed = 0;

  for (let i = 0; i < COUNT; i++) {
    let chosen = null;
    let first = null;

    for (let attempt = 0; attempt < 40; attempt++) {
      const c = {
        x: (rand(seed) - 0.5) * 5.4,
        y: (rand(seed + 40) - 0.5) * 2.4 + 0.05,
        z: (rand(seed + 80) - 0.5) * 3.2,
        rx: (rand(seed + 120) - 0.5) * 0.7,
        ry: (rand(seed + 160) - 0.5) * 2.2,
        rz: (rand(seed + 200) - 0.5) * 0.7,
      };
      seed += 1;
      if (!first) first = c;

      const clear = placed.every(
        (o) =>
          Math.hypot(o.x - c.x, o.z - c.z) >= SHEET_ACROSS ||
          Math.abs(o.y - c.y) >= SHEET_CLEAR,
      );
      if (clear) {
        chosen = c;
        break;
      }
    }

    placed.push(chosen ?? first!);
  }

  return placed;
})();

/** Which pyramid layer a block belongs to, counting from the bottom. */
const layerOf = (i: number) => {
  let acc = 0;
  for (let l = 0; l < PYRAMID.length; l++) {
    acc += PYRAMID[l];
    if (i < acc) return l;
  }
  return PYRAMID.length - 1;
};

function pyramidSlot(i: number): [number, number, number] {
  const layer = layerOf(i);
  const before = PYRAMID.slice(0, layer).reduce((a, b) => a + b, 0);
  const inLayer = i - before;
  const size = PYRAMID[layer];
  const cols = Math.min(size, 4);
  const rows = Math.ceil(size / cols);
  const col = inLayer % cols;
  const row = Math.floor(inLayer / cols);
  return [
    (col - (cols - 1) / 2) * 0.88,
    -1.5 + layer * 0.62,
    (row - (rows - 1) / 2) * 0.88,
  ];
}

function targetsFor(stage: number): Target[] {
  return Array.from({ length: COUNT }, (_, i): Target => {
    /* 01 — In: raw material, unsorted. */
    if (stage === 0) {
      const s = PILE[i];
      return {
        position: [s.x, s.y, s.z],
        rotation: [s.rx, s.ry, s.rz],
        scale: [0.98, 0.07, 0.7],
        colour: i % 5 === 0 ? PALETTE.depth[2] : "#b9b6b4",
        opacity: 1,
      };
    }

    /* 02 — Map: every concept listed flat. Taught in blue, assumed in pale. */
    if (stage === 1) {
      const col = i % 6;
      const row = Math.floor(i / 6);
      const assumed = i % 3 === 2;
      return {
        position: [(col - 2.5) * 0.92, -1.4, (row - 1.5) * 0.92],
        rotation: [0, 0, 0],
        scale: [0.7, 0.14, 0.7],
        colour: assumed ? PALETTE.depth[4] : PALETTE.depth[1],
        opacity: 1,
      };
    }

    /* 03 / 04 — Order: sorted so nothing sits above a missing foundation. */
    const slot = pyramidSlot(i);
    const layer = layerOf(i);
    const colour = PALETTE.depth[PYRAMID.length - 1 - layer];

    if (stage === 2) {
      return {
        position: slot,
        rotation: [0, 0, 0],
        scale: [0.72, 0.44, 0.72],
        colour,
        opacity: 1,
      };
    }

    /* 04 — Teach: one path pulled forward, opening level by level.
       The blocks are moved to a column of their own rather than nudged
       forward in place. Nudged in place they kept the x and z of their slot,
       and since the 4-wide layers sit half a cell off the 3-wide and 1-wide
       ones, the five never lined up — what should read as one path down
       through the stack read as five loose blocks, one of them stranded on
       its own at the far corner. */
    const onShaft = SHAFT.includes(i);
    return {
      position: onShaft
        ? [SHAFT_OUT * RIGHT[0], slot[1], SHAFT_OUT * RIGHT[2]]
        : [
            slot[0] + STACK_ASIDE * RIGHT[0],
            slot[1],
            slot[2] + STACK_ASIDE * RIGHT[2],
          ],
      rotation: [0, 0, 0],
      scale: onShaft ? [0.82, 0.5, 0.82] : [0.72, 0.44, 0.72],
      colour,
      opacity: onShaft ? 1 : 0.18,
    };
  });
}

function Block({ target }: { target: Target }) {
  const mesh = useRef<Mesh>(null);
  const colour = useMemo(() => new Color(target.colour), []);
  const next = useMemo(() => new Color(), []);

  useFrame((_, delta) => {
    const m = mesh.current;
    if (!m) return;
    const k = Math.min(1, delta * 3.4);

    m.position.x += (target.position[0] - m.position.x) * k;
    m.position.y += (target.position[1] - m.position.y) * k;
    m.position.z += (target.position[2] - m.position.z) * k;

    m.rotation.x += (target.rotation[0] - m.rotation.x) * k;
    m.rotation.y += (target.rotation[1] - m.rotation.y) * k;
    m.rotation.z += (target.rotation[2] - m.rotation.z) * k;

    m.scale.x += (target.scale[0] - m.scale.x) * k;
    m.scale.y += (target.scale[1] - m.scale.y) * k;
    m.scale.z += (target.scale[2] - m.scale.z) * k;

    next.set(target.colour);
    colour.lerp(next, k);

    const mat = m.material as MeshLambertMaterial;
    mat.color.copy(colour);
    mat.opacity += (target.opacity - mat.opacity) * k;
  });

  return (
    <mesh ref={mesh}>
      <boxGeometry args={[1, 1, 1]} />
      <meshLambertMaterial color={target.colour} transparent opacity={1} />
      {/* The outline fades with the block, otherwise the receded material
          reads as a cage of wireframe rather than as something set aside. */}
      <Edges threshold={15} color={PALETTE.ink} transparent opacity={target.opacity} />
    </mesh>
  );
}

/* The world box the widest of the four arrangements needs.

   Stage 01 is the largest: the pile scatters 5.4 across and 3.2 deep, and under
   this camera the depth leans into the horizontal as well, so the drawing is
   about 7.4 units wide on screen where the pile itself is only 5.4. The scene
   was held at a fixed zoom of 88, which is 7.4 x 88 = 650px of drawing — fine
   in a frame 1000px across and a third of the way off both edges of a phone. */
const WORLD = { width: 7.2, height: 5.6 } as const;

function Lattice({
  stage,
  spin,
  pipeline,
  materialOptional,
}: {
  stage: number;
  spin: boolean;
  pipeline: Content["pipeline"];
  materialOptional: string;
}) {
  const group = useRef<Group>(null);
  const targets = useMemo(() => targetsFor(stage), [stage]);
  const narrow = useCanvasWidth() < NARROW;
  useSway(group, { amount: 0.4, spin, spinRate: 0.12 });

  return (
    <group ref={group} position={[0, -0.15, 0]}>
      <FitWidth worldWidth={WORLD.width} worldHeight={WORLD.height} maxZoom={88} />
      {targets.map((t, i) => (
        <Block key={i} target={t} />
      ))}

      <Html position={[0, 2.15, 0]} center zIndexRange={[10, 0]}>
        <div
          style={{
            display: "grid",
            justifyItems: "center",
            gap: 4,
            whiteSpace: "nowrap",
          }}
        >
          <span className={narrow ? labelClass.small.accent : labelClass.accent}>
            {pipeline[stage].n} — {pipeline[stage].title}
          </span>
          {/* Only under the pile: the heap of pages is the obvious way in, and
              on its own it implies it is the only one. */}
          {stage === 0 && (
            <span
              className={narrow ? labelClass.small.ghost : labelClass.ghost}
              /* It sits low enough to cross the top sheets of the pile, so it
                 carries its own paper behind it rather than reading through
                 whatever happens to be under it. */
              style={{ background: "var(--paper)", padding: "2px 6px" }}
            >
              {materialOptional}
            </span>
          )}
        </div>
      </Html>
    </group>
  );
}

export default function LatticeScene({
  viz,
  pipeline,
  materialOptional,
  height = 480,
  autoplay = true,
}: {
  viz: Content["viz"];
  pipeline: Content["pipeline"];
  materialOptional: string;
  height?: number;
  autoplay?: boolean;
}) {
  const reduced = useReducedMotion();
  const [stage, setStage] = useState(0);
  const [touched, setTouched] = useState(false);

  // Cycle on its own until the visitor takes over, then stay where they put it.
  useEffect(() => {
    if (!autoplay || touched || reduced) return;
    const id = setInterval(() => setStage((s) => (s + 1) % pipeline.length), 4200);
    return () => clearInterval(id);
  }, [autoplay, touched, reduced, pipeline.length]);

  return (
    <div style={{ display: "grid", gap: "var(--s4)" }}>
      <Frame
        title={viz.lattice.title}
        hint={touched ? viz.lattice.pickHint : viz.playingHint}
        height={height}
        steps={pipeline.map((p) => `${p.n} — ${p.tag}`)}
        activeStep={stage}
        onStep={(i) => {
          setTouched(true);
          setStage(i);
        }}
      >
        <Stage zoom={88}>
          <Lattice
            stage={stage}
            spin={false}
            pipeline={pipeline}
            materialOptional={materialOptional}
          />
        </Stage>
      </Frame>

      <div
        style={{
          borderTop: "var(--rule-w) solid var(--rule)",
          paddingTop: "var(--s4)",
        }}
      >
        <p className="h4" style={{ marginBottom: 6 }}>
          {pipeline[stage].title}
        </p>
        <p className="small" style={{ maxWidth: "62ch" }}>
          {pipeline[stage].long}
        </p>
      </div>
    </div>
  );
}
