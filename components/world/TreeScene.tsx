"use client";

import { OrbitControls } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, useLayoutEffect, useRef, type ComponentRef, type RefObject } from "react";
import type { PerspectiveCamera } from "three";
import { isChristmas } from "@/lib/game/unlock";
import type { TreeState } from "@/lib/tree";
import { ChristmasTree } from "./Tree";
import type { WorldApi } from "./World";

const noop = () => {};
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

/** The child's tree on its own, full screen, turning round the trunk. Client-only (WebGL). */
export default function TreeScene({
  tree,
  readDays,
  selected,
  onApi,
  onTap,
  onOrnamentDown,
}: {
  tree: TreeState | null;
  readDays: number[];
  selected: number;
  onApi: (patch: Partial<WorldApi>) => void;
  onTap: (anchor: number) => void;
  onOrnamentDown: (anchor: number, e: PointerEvent) => void;
}) {
  const orbit = useRef<Orbit>(null);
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
          days={readDays}
          christmas={isChristmas()}
          night={false}
          editing
          selected={selected}
          preview={null}
          sparkles
          spinnable={false}
          onApi={onApi}
          onPick={noop}
          onTap={onTap}
          onOrnamentDown={(a, e) => {
            // The tree turns the controls off while an ornament is pressed (for dragging in the village); here nothing drags, so turn them back on.
            const end = new AbortController();
            const on = () => {
              if (orbit.current) orbit.current.enabled = true;
              end.abort();
            };
            addEventListener("pointerup", on, { signal: end.signal });
            addEventListener("pointercancel", on, { signal: end.signal });
            onOrnamentDown(a, e);
          }}
        />
      </Suspense>
      <Controls orbit={orbit} />
    </Canvas>
  );
}
