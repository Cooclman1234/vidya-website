"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Edges, Html, Line } from "@react-three/drei";
import { Color, type Group, type Mesh, type MeshLambertMaterial } from "three";
import {
  Frame,
  FitWidth,
  NARROW,
  Stage,
  PALETTE,
  ease,
  labelClass,
  useCanvasWidth,
  useHoverCursor,
  useSway,
} from "./Frame";
import type { Content } from "@/lib/content/en";
import { useReducedMotion } from "@/lib/useReducedMotion";

/* -------------------------------------------------------------------------- *
 * The prerequisite graph.
 *
 * A lecture is not a list, it is a graph with edges pointing downward. This is
 * that graph being walked in teaching order: the wave starts at the ground and
 * climbs, because nothing is explained before the thing it stands on.
 * -------------------------------------------------------------------------- */

/* Geometry only. The tier NAMES come in with the copy — the model is the same
   object in every language. Index order matches viz.graph.tiers. */
const TIERS = [
  { y: 2.3, count: 1, spread: 0.0 },
  { y: 1.15, count: 3, spread: 1.35 },
  { y: 0.0, count: 5, spread: 2.2 },
  { y: -1.15, count: 6, spread: 2.9 },
  { y: -2.3, count: 7, spread: 3.4 },
] as const;

/* Seconds a tier stays lit before the wave climbs to the next one. At 0.9 the
   five tiers cycled in four and a half seconds, which is faster than the eye
   can read the label naming each one — the labels flickered rather than being
   read. Long enough now to finish reading one before it moves on. */
const TIER_DWELL = 2.1;

type Node = {
  id: number;
  tier: number;
  pos: [number, number, number];
};

function rand(seed: number) {
  const x = Math.sin(seed * 91.7 + 47.3) * 24634.6345;
  return x - Math.floor(x);
}

function buildGraph() {
  const nodes: Node[] = [];
  const byTier: number[][] = [];

  TIERS.forEach((tier, t) => {
    const ids: number[] = [];
    for (let i = 0; i < tier.count; i++) {
      const angle = (i / tier.count) * Math.PI * 2 + t * 0.8;
      const r = tier.spread * (0.72 + rand(t * 20 + i) * 0.4);
      const id = nodes.length;
      nodes.push({
        id,
        tier: t,
        pos: [Math.cos(angle) * r, tier.y, Math.sin(angle) * r * 0.66],
      });
      ids.push(id);
    }
    byTier.push(ids);
  });

  // Every node rests on one or two nodes in the tier below it.
  const edges: [Node, Node][] = [];
  for (let t = 0; t < TIERS.length - 1; t++) {
    byTier[t].forEach((id, i) => {
      const below = byTier[t + 1];
      const a = below[i % below.length];
      const b = below[(i + 1 + Math.floor(rand(id) * 2)) % below.length];
      edges.push([nodes[id], nodes[a]]);
      if (a !== b) edges.push([nodes[id], nodes[b]]);
    });
  }

  return { nodes, edges };
}

function NodeCube({
  node,
  active,
  onHover,
}: {
  node: Node;
  active: boolean;
  onHover: (t: number | null) => void;
}) {
  const mesh = useRef<Mesh>(null);
  const cursor = useHoverCursor();
  const colour = useMemo(() => new Color(PALETTE.depth[node.tier] ?? PALETTE.depth[4]), [node.tier]);
  const dim = useMemo(() => new Color("#cfcdcb"), []);
  const work = useMemo(() => new Color(), []);

  useFrame((_, delta) => {
    const m = mesh.current;
    if (!m) return;
    const k = ease(2.6, delta);
    const targetScale = active ? 1.28 : 0.9;
    m.scale.x += (targetScale - m.scale.x) * k;
    m.scale.y += (targetScale - m.scale.y) * k;
    m.scale.z += (targetScale - m.scale.z) * k;

    work.copy(active ? colour : dim);
    const mat = m.material as MeshLambertMaterial;
    mat.color.lerp(work, k);
  });

  return (
    <mesh
      ref={mesh}
      position={node.pos}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover(node.tier);
        cursor(true);
      }}
      onPointerOut={() => {
        onHover(null);
        cursor(false);
      }}
    >
      <boxGeometry args={[0.46, 0.34, 0.46]} />
      <meshLambertMaterial color={PALETTE.depth[node.tier]} />
      <Edges threshold={15} color={PALETTE.ink} />
    </mesh>
  );
}

function Graph({
  spin,
  onTier,
  narrow,
}: {
  spin: boolean;
  onTier: (t: number) => void;
  narrow: boolean;
}) {
  const group = useRef<Group>(null);
  const { nodes, edges } = useMemo(buildGraph, []);
  const [wave, setWave] = useState(TIERS.length - 1);
  const [hover, setHover] = useState<number | null>(null);
  const clock = useRef(0);

  useSway(group, { amount: 0.5, spin, spinRate: 0.095 });

  useFrame((_, delta) => {
    clock.current += delta;
    if (clock.current > TIER_DWELL) {
      clock.current = 0;
      // Climb from the ground tier upward, then start again.
      setWave((w) => (w - 1 < 0 ? TIERS.length - 1 : w - 1));
    }
  });

  const activeTier = hover ?? wave;
  useEffect(() => onTier(activeTier), [activeTier, onTier]);

  /* Nudged aside only when there is an axis beside it to make room for. */
  const sx = narrow ? 0 : GRAPH_SX;

  return (
    <group ref={group} position={[sx * SCREEN_RIGHT[0], 0, sx * SCREEN_RIGHT[2]]}>
      {edges.map(([a, b], i) => (
        <Line
          key={i}
          points={[a.pos, b.pos]}
          color={a.tier === activeTier || b.tier === activeTier ? PALETTE.accent : "#c8c6c4"}
          lineWidth={a.tier === activeTier || b.tier === activeTier ? 2 : 1}
        />
      ))}

      {nodes.map((node) => (
        <NodeCube
          key={node.id}
          node={node}
          active={node.tier === activeTier}
          onHover={setHover}
        />
      ))}

    </group>
  );
}

/**
 * A fixed axis of tier names beside the graph. It never turns with the model.
 *
 * Under an axonometric camera a label's height on screen depends on x and z as
 * well as y, so the offset runs along the camera's screen-right vector. That is
 * the only direction that moves a label sideways without moving it up or down.
 */
const SCREEN_RIGHT = [0.7475, 0, -0.6644] as const; // normalise(cross(up, camera))
const AXIS_SX = -3.2; // where the axis sits along the screen-right vector
/* The model, nudged right to leave the axis its column — measured along the
   SAME screen-right vector as the labels, not along world X.

   Along world X it does not stay level: under this camera the screen-up vector
   is (-0.181, 0.962, -0.203), so a shift of 2.7 along X also drags the model
   2.7 x -0.181 = 0.49 world units DOWN the screen. Every tier was sitting
   about 21px below the label naming it. Offsetting along screen-right is the
   one direction that moves the model sideways without moving it vertically,
   which is why the labels already used it. 2.02 reproduces the horizontal
   placement the old 2.7 along X had. */
const GRAPH_SX = 2.02;

function TierAxis({ active, labels }: { active: number; labels: string[] }) {
  return (
    <group>
      {TIERS.map((tier, i) => (
        <Html
          key={i}
          position={[
            AXIS_SX * SCREEN_RIGHT[0],
            tier.y,
            AXIS_SX * SCREEN_RIGHT[2],
          ]}
          zIndexRange={[10, 0]}
          style={{ transform: "translate(-100%, -50%)" }}
        >
          <span className={i === active ? labelClass.accent : labelClass.ghost}>
            {labels[i] ?? ""}
          </span>
        </Html>
      ))}
    </group>
  );
}

/**
 * The graph itself, plus whichever way of naming its tiers the canvas has room
 * for.
 *
 * On anything wider than a phone that is the fixed axis down the left. Below
 * NARROW the axis cannot be drawn at all: its longest name is over half the
 * width of a 375px screen, so on a phone the five labels were laid across the
 * left edge of the canvas with their first words cut off, and the model — still
 * carrying the offset that had been making room for them — was pushed off the
 * right. So the phone gets one label instead of five, naming only the tier the
 * wave is on, centred over a model that now sits in the middle of its frame.
 */
function Scene({
  spin,
  tier,
  onTier,
  labels,
}: {
  spin: boolean;
  tier: number;
  onTier: (t: number) => void;
  labels: string[];
}) {
  const isNarrow = useCanvasWidth() < NARROW;

  return (
    <>
      {/* The world box the drawing has to fit inside. The wide one carries the
          axis column on its left; the narrow one is the graph alone. Capped at
          the zoom the scene was drawn for, so no frame large enough to hold it
          comfortably has it blown up past that. */}
      <FitWidth
        worldWidth={isNarrow ? 9.0 : 13.2}
        worldHeight={7.4}
        maxZoom={44}
      />

      {isNarrow ? (
        <ActiveTier label={labels[tier] ?? ""} />
      ) : (
        <TierAxis active={tier} labels={labels} />
      )}

      <Graph spin={spin} onTier={onTier} narrow={isNarrow} />
    </>
  );
}

/** The one label a phone-width canvas has room for: the tier being walked. */
function ActiveTier({ label }: { label: string }) {
  return (
    <Html position={[0, 3.0, 0]} center zIndexRange={[10, 0]}>
      <span className={labelClass.small.accent}>{label}</span>
    </Html>
  );
}

export default function GraphScene({
  viz,
  height = 480,
  spin = true,
  title,
}: {
  viz: Content["viz"];
  height?: number;
  spin?: boolean;
  title?: string;
}) {
  const reduced = useReducedMotion();
  const [tier, setTier] = useState(TIERS.length - 1);
  const onTier = useCallback((t: number) => setTier(t), []);

  return (
    <Frame title={title ?? viz.graph.title} hint={viz.graph.hint} height={height}>
      {/* A flatter camera than the other scenes: here the vertical order is
          the whole point, so the tiers must not fold into each other. */}
      <Stage zoom={44} cameraPosition={[8, 3.4, 9]}>
        <Scene
          spin={spin && !reduced}
          tier={tier}
          onTier={onTier}
          labels={viz.graph.tiers}
        />
      </Stage>
    </Frame>
  );
}
