"use client";

import { useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Edges, Html } from "@react-three/drei";
import type { Group, Mesh, MeshLambertMaterial } from "three";
import {
  Frame,
  FitWidth,
  NARROW,
  Stage,
  PALETTE,
  labelClass,
  useCanvasWidth,
  useHoverCursor,
  useSway,
} from "./Frame";
import type { Content } from "@/lib/content/en";
import { useReducedMotion } from "@/lib/useReducedMotion";
import s from "./Strata.module.css";

/** How long the automatic descent rests on each level. */
const DWELL = 2600;

/* Geometry of the stack: narrow at the top, widening as it goes down.
   Built from the layer COUNT rather than from the copy, so the model is the
   same object in every language and only the names travel. */
const LAYER_COUNT = 5;

const LAYERS = Array.from({ length: LAYER_COUNT }, (_, i) => ({
  width: 2.3 + i * 0.82,
  depth: (2.3 + i * 0.82) * 0.6,
  height: i === LAYER_COUNT - 1 ? 0.42 : 0.34,
  y: 2.35 - i * 1.08,
  colour: PALETTE.depth[i] ?? PALETTE.depth[PALETTE.depth.length - 1],
}));

function Slab({
  layer,
  index,
  name,
  revealed,
  selected,
  showLabel,
  onSelect,
}: {
  layer: (typeof LAYERS)[number];
  index: number;
  name: string;
  revealed: boolean;
  selected: boolean;
  showLabel: boolean;
  onSelect: () => void;
}) {
  const mesh = useRef<Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const cursor = useHoverCursor();

  useFrame((_, delta) => {
    const m = mesh.current;
    if (!m) return;
    const k = Math.min(1, delta * 6);

    // A hidden layer sits a little lower and a little smaller, so revealing it
    // reads as the stack growing downward rather than as a light switching on.
    const targetY = revealed ? layer.y : layer.y - 0.55;
    const targetScale = revealed ? (hovered || selected ? 1.045 : 1) : 0.88;

    m.position.y += (targetY - m.position.y) * k;
    m.scale.x += (targetScale - m.scale.x) * k;
    m.scale.z += (targetScale - m.scale.z) * k;

    const mat = m.material as MeshLambertMaterial;
    const targetOpacity = revealed ? 1 : 0.1;
    mat.opacity += (targetOpacity - mat.opacity) * k;
  });

  return (
    <mesh
      ref={mesh}
      position={[0, layer.y - 0.55, 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        cursor(true);
      }}
      onPointerOut={() => {
        setHovered(false);
        cursor(false);
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      <boxGeometry args={[layer.width, layer.height, layer.depth]} />
      <meshLambertMaterial color={layer.colour} transparent opacity={0.1} />
      <Edges threshold={15} color={PALETTE.ink} transparent opacity={revealed ? 1 : 0.3} />

      {revealed && showLabel && (
        <Html
          position={[layer.width / 2 + 0.28, 0, 0]}
          center={false}
          zIndexRange={[10, 0]}
          style={{ transform: "translateY(-50%)" }}
        >
          <span className={selected ? labelClass.accent : labelClass.base}>
            {index === 0 ? name : `↓ ${name}`}
          </span>
        </Html>
      )}
    </mesh>
  );
}

/** Thin piers showing that each layer physically rests on the one beneath. */
function Piers({ revealedCount }: { revealedCount: number }) {
  return (
    <>
      {LAYERS.slice(0, Math.max(0, revealedCount - 1)).map((layer, i) => {
        const below = LAYERS[i + 1];
        const midY = (layer.y + below.y) / 2;
        const span = layer.y - below.y;
        const x = layer.width * 0.32;
        const z = layer.depth * 0.28;
        return [
          [x, z],
          [-x, -z],
        ].map(([px, pz], k) => (
          <mesh key={`${i}-${k}`} position={[px, midY, pz]}>
            <boxGeometry args={[0.09, span, 0.09]} />
            <meshLambertMaterial color={PALETTE.ink} transparent opacity={0.35} />
          </mesh>
        ));
      })}
    </>
  );
}

/* The world box the stack occupies, with a little air.

   The stack is 5.58 across and 3.35 deep at its widest layer and spans 4.7 in
   height; under this camera the depth leans into both screen axes, which is
   why the height allowance is the larger of the two even though the model is
   wider than it is tall. */
const WORLD = { width: 6.6, height: 7.2 } as const;

/* The stack is not symmetric about y = 0: the bottom layer is more than twice
   the width and depth of the top one, and under this camera both of those lean
   downward on screen, so the drawing hangs about 0.3 world units below the
   origin before anything is moved, and a layer that has not been opened yet
   sits another 0.55 lower still. In a frame 480px tall none of that shows; in
   a 323px one it and the -0.4 nudge together put the bottom slab through the
   floor of the frame. `CENTRED` is the offset that actually centres it. */
const CENTRED = 0.6;

function Stack({
  revealedCount,
  selected,
  onSelect,
  spin,
  showLabels,
  offsetX,
  offsetY,
  names,
}: {
  revealedCount: number;
  selected: number;
  onSelect: (i: number) => void;
  spin: boolean;
  /** Only where there is width beside the model to hang them in. */
  showLabels: boolean;
  offsetX: number;
  offsetY: number;
  names: string[];
}) {
  const group = useRef<Group>(null);
  useSway(group, { amount: 0.34, spin, spinRate: 0.16 });

  return (
    <group ref={group} position={[offsetX, offsetY, 0]}>
      <Piers revealedCount={revealedCount} />
      {LAYERS.map((layer, i) => (
        <Slab
          key={i}
          layer={layer}
          index={i}
          name={names[i] ?? ""}
          revealed={i < revealedCount}
          selected={selected === i}
          showLabel={showLabels}
          onSelect={() => onSelect(i)}
        />
      ))}
    </group>
  );
}

/**
 * The stack, sized and placed for the canvas it actually got.
 *
 * On a wide frame it keeps its old arrangement: shifted left, with each layer's
 * name hanging off its right edge. A phone-width frame has room for one or the
 * other and not both — the longest name is most of the width of a 375px screen
 * — and the labels were being drawn straight off the right edge of the canvas
 * with the model pushed off the left. So below NARROW the labels come off and
 * the stack moves back to the middle. Nothing is lost by it: the paragraph
 * under the frame already names the level that is open, and follows the same
 * `selected` state the accent label did.
 */
function Fitted({
  interactive,
  revealed,
  selected,
  onSelect,
  spin,
  names,
}: {
  interactive: boolean;
  revealed: number;
  selected: number;
  onSelect: (i: number) => void;
  spin: boolean;
  names: string[];
}) {
  const narrow = useCanvasWidth() < NARROW;
  const labels = interactive && !narrow;

  return (
    <>
      <FitWidth
        /* Room for the label column on the right where one is drawn. */
        worldWidth={labels ? WORLD.width + 3.6 : WORLD.width}
        worldHeight={WORLD.height}
        maxZoom={interactive ? 44 : 52}
      />
      <Stack
        revealedCount={revealed}
        selected={selected}
        onSelect={onSelect}
        spin={spin}
        showLabels={labels}
        offsetX={labels ? -1.6 : 0}
        offsetY={narrow ? CENTRED : -0.4}
        names={names}
      />
    </>
  );
}

export default function StrataScene({
  viz,
  depthLevels,
  interactive = true,
  height = 480,
  spin = false,
  title,
}: {
  viz: Content["viz"];
  depthLevels: Content["depthLevels"];
  interactive?: boolean;
  height?: number;
  spin?: boolean;
  title?: string;
}) {
  const reduced = useReducedMotion();
  const [revealed, setRevealed] = useState(interactive ? 1 : LAYERS.length);
  const [selected, setSelected] = useState(0);
  const [touched, setTouched] = useState(false);

  /* It descends on its own, one level every few seconds, and starts again from
     the concept when it reaches the floor — the whole claim of the page plays
     out without anybody having to work out that the strip below is a control.
     The first click hands it over for good. */
  useEffect(() => {
    if (!interactive || touched || reduced) return;
    const id = setInterval(
      () => setRevealed((n) => (n >= LAYERS.length ? 1 : n + 1)),
      DWELL,
    );
    return () => clearInterval(id);
  }, [interactive, touched, reduced]);

  /* Reading follows the level that was last opened, however it was opened. A
     click straight onto a lower slab sets `selected` itself and lands here
     with the same answer. */
  useEffect(() => setSelected(revealed - 1), [revealed]);

  const atFloor = revealed >= LAYERS.length;
  const current = depthLevels[Math.min(selected, depthLevels.length - 1)];

  return (
    <div style={{ display: "grid", gap: "var(--s4)" }}>
      <Frame
        title={title ?? viz.strata.title}
        hint={
          !interactive
            ? viz.dragHint
            : touched
              ? viz.strata.touchedHint
              : viz.playingHint
        }
        height={height}
        steps={
          interactive
            ? [viz.strata.deeper, viz.strata.collapse]
            : undefined
        }
        activeStep={-1}
        onStep={(i) => {
          setTouched(true);
          if (i === 0) setRevealed((n) => Math.min(LAYERS.length, n + 1));
          else setRevealed(1);
        }}
      >
        <Stage zoom={interactive ? 44 : 52}>
          <Fitted
            interactive={interactive}
            revealed={revealed}
            selected={selected}
            onSelect={(i) => {
              setTouched(true);
              setSelected(i);
              setRevealed((n) => Math.max(n, i + 1));
            }}
            spin={spin && !reduced}
            names={depthLevels.map((d) => d.name)}
          />
        </Stage>
      </Frame>

      {interactive && (
        <div className={s.readout}>
          <div>
            <p className="h4" style={{ fontSize: 23, lineHeight: "30px", marginBottom: 8 }}>
              {current.name}
            </p>
            <p className="body body--muted" style={{ maxWidth: "56ch" }}>
              {current.body}
            </p>
            <p
              className="body"
              style={{ marginTop: 10, color: "var(--accent)", fontWeight: 600 }}
            >
              {current.example}
            </p>
          </div>
          <p className={`eyebrow ${s.depth}`}>
            {atFloor
              ? viz.strata.atFloor
              : viz.strata.depthOf
                  .replace("{n}", String(revealed - 1))
                  .replace("{of}", String(LAYERS.length - 1))}
          </p>
        </div>
      )}
    </div>
  );
}
