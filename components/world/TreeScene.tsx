"use client";

import { OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense, useRef, type ComponentRef } from "react";
import { isChristmas } from "@/lib/game/unlock";
import type { TreeState } from "@/lib/tree";
import { ChristmasTree } from "./Tree";
import type { WorldApi } from "./World";

const noop = () => {};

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
  const orbit = useRef<ComponentRef<typeof OrbitControls>>(null);
  return (
    <Canvas camera={{ position: [0, 2.4, 7], fov: 40 }} dpr={[1, 2]} style={{ touchAction: "none" }}>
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
          onApi={onApi}
          onPick={noop}
          onTap={onTap}
          onOrnamentDown={(a, e) => {
            // The tree turns the controls off while an ornament is pressed (for dragging in the village); here nothing drags, so turn them back on.
            addEventListener("pointerup", () => orbit.current && (orbit.current.enabled = true), { once: true });
            onOrnamentDown(a, e);
          }}
        />
      </Suspense>
      <OrbitControls
        ref={orbit}
        makeDefault
        enablePan={false}
        target={[0, 2, 0]}
        minDistance={4}
        maxDistance={10}
        minPolarAngle={0.9}
        maxPolarAngle={1.7}
      />
    </Canvas>
  );
}
