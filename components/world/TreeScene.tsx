"use client";

import { OrbitControls } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, useLayoutEffect, useMemo, useRef, type ComponentRef, type RefObject } from "react";
import type { PerspectiveCamera } from "three";
import { isChristmas } from "@/lib/game/unlock";
import { MAX_DRAWN, spots, type ItemKind } from "@/lib/dioceseTree";
import { FEATURES, type TreeState } from "@/lib/tree";
import { ChristmasTree } from "./Tree";

const noop = () => {};
const GARLAND = [FEATURES.garland]; // a bare diocese tree has only its garland
const FOV = 40;
const TARGET_Y = 2.2; // middle of the tree
const TREE_H = 4.6;
const TREE_W = 3.6;
const MARGIN = 1.15;

/** Camera distance that fits the whole tree, with a margin, in a viewport of this aspect (width / height). */
function fitDistance(aspect: number, fov = FOV) {
  const tan = Math.tan(((fov / 2) * Math.PI) / 180);
  return MARGIN * Math.max(TREE_H / 2 / tan, TREE_W / 2 / (tan * aspect));
}

type Orbit = ComponentRef<typeof OrbitControls>;

/** Orbit controls framed to the viewport: refits (and resets the view) when the canvas changes shape. */
function Controls({ orbit }: { orbit: RefObject<Orbit | null> }) {
  const { camera, size } = useThree();
  const d = fitDistance(size.width / size.height, (camera as PerspectiveCamera).fov);
  useLayoutEffect(() => {
    camera.position.set(0, TARGET_Y + d * 0.15, d);
    orbit.current?.update();
  }, [camera, d, orbit]);
  return (
    <OrbitControls
      ref={orbit}
      makeDefault
      enablePan={false}
      target={[0, TARGET_Y, 0]}
      minDistance={d * 0.7}
      maxDistance={d * 1.3}
      minPolarAngle={0.9}
      maxPolarAngle={1.7}
    />
  );
}

/** A diocese tree on its own, full screen, turning round the trunk, read-only. Client-only (WebGL). */
export default function TreeScene({ placed, bulbs }: { placed: ItemKind[]; bulbs: number }) {
  const orbit = useRef<Orbit>(null);
  const spotList = useMemo(() => spots(placed.length), [placed.length]);
  // shortcut: only the newest MAX_DRAWN items are drawn (each is its own model copy); instance them if dioceses go far past it.
  const tree = useMemo<TreeState>(() => {
    const from = Math.max(0, placed.length - MAX_DRAWN);
    return { v: 1, lights: true, color: "multi", items: placed.slice(from).map((k, i) => ({ k, a: from + i })) };
  }, [placed]);
  return (
    <Canvas camera={{ position: [0, 2.4, 7], fov: FOV }} dpr={[1, 2]} style={{ touchAction: "none" }}>
      <color attach="background" args={["#7cc0f0"]} />
      {/* Sunny afternoon, lit from the upper left like the painting (same as the village by day) */}
      <hemisphereLight args={["#fff6e0", "#7a6040", 2.2]} />
      <directionalLight position={[-8, 12, 14]} intensity={2.4} color="#fff0d0" />
      <Suspense fallback={null}>
        <ChristmasTree
          position={[0, 0, 0]}
          scale={1}
          state={tree}
          days={GARLAND}
          christmas={isChristmas()}
          night={false}
          editing={false}
          selected={-1}
          preview={null}
          sparkles
          spinnable={false}
          spotList={spotList}
          bulbs={bulbs}
          onApi={noop}
          onPick={noop}
          onTap={noop}
          onOrnamentDown={noop}
        />
      </Suspense>
      <Controls orbit={orbit} />
    </Canvas>
  );
}
