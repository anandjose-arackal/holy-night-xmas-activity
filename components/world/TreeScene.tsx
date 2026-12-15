"use client";

import { Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, type ComponentRef, type RefObject } from "react";
import * as THREE from "three";
import { asset } from "@/lib/asset";
import { isChristmas } from "@/lib/game/unlock";
import { MAX_DRAWN, spots, type ItemKind } from "@/lib/dioceseTree";
import type { TreeState } from "@/lib/tree";
import { NoGl } from "./NoGl";
import { ChristmasTree } from "./Tree";

const noop = () => {};
// Made with: node scripts/simplify-glb.mjs <conifer.glb> public/models/diocese-tree.glb 300000 --tex=2048 --uv=5, then compress-glb.mjs (7.3 MB)
const TREE_GLB = asset("/models/diocese-tree.glb");
const NO_DAYS: number[] = []; // no garland or day-unlocked extras on the diocese tree
const FOV = 40;
const TARGET_Y = 2.2; // middle of the tree
const TREE_H = 4.6;
const TREE_W = 3.1; // lowest branches, as they look from the front
const MARGIN = 1.15;
const LIFT = 0.15; // camera height above the middle, per unit of distance
const TILT = Math.atan2(1, LIFT); // fixed view angle: the tree only turns round its trunk // room above and below the tree
const WIDTH_FILL = 0.9; // on a narrow (phone) screen the lowest branches span 90% of the width

/** Camera distance that fits the whole tree in a viewport of this aspect (width / height). */
function fitDistance(aspect: number, fov = FOV) {
  const tan = Math.tan(((fov / 2) * Math.PI) / 180);
  return Math.max((MARGIN * TREE_H) / 2 / tan, TREE_W / 2 / (tan * aspect) / WIDTH_FILL);
}

type Orbit = ComponentRef<typeof OrbitControls>;

/** Orbit controls framed to the viewport: refits (and resets the view) when the canvas changes shape. */
function Controls({ orbit }: { orbit: RefObject<Orbit | null> }) {
  const { camera, size } = useThree();
  const d = fitDistance(size.width / size.height, (camera as THREE.PerspectiveCamera).fov);
  useLayoutEffect(() => {
    camera.position.set(0, TARGET_Y + d * LIFT, d);
    orbit.current?.update();
  }, [camera, d, orbit]);
  return (
    <OrbitControls
      ref={orbit}
      makeDefault
      enablePan={false}
      target={[0, TARGET_Y, 0]}
      enableZoom={false}
      minPolarAngle={TILT}
      maxPolarAngle={TILT}
    />
  );
}

const BASE_R = 1.25;
const BASE_H = 0.5;

/** Red name board with a gold edge, drawn on a canvas so any script (Malayalam too) shows in the page font. */
function plaque(label: string) {
  const c = Object.assign(document.createElement("canvas"), { width: 1024, height: 256 });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const draw = () => {
    const g = c.getContext("2d")!;
    g.clearRect(0, 0, 1024, 256);
    g.fillStyle = "#f5c542";
    g.beginPath();
    g.roundRect(6, 20, 1012, 216, 36);
    g.fill();
    const red = g.createLinearGradient(0, 30, 0, 226);
    red.addColorStop(0, "#d8333a");
    red.addColorStop(1, "#7e1418");
    g.fillStyle = red;
    g.beginPath();
    g.roundRect(20, 34, 984, 188, 26);
    g.fill();
    const font = getComputedStyle(document.documentElement).getPropertyValue("--font-display").trim() || "Georgia, serif";
    let px = 104;
    do g.font = `bold ${px--}px ${font}`;
    while (px > 40 && g.measureText(label).width > 900);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#5a0e12";
    g.fillText(label, 512, 134);
    g.fillStyle = "#fff3d0";
    g.fillText(label, 512, 130);
    tex.needsUpdate = true;
  };
  draw();
  document.fonts?.ready.then(draw); // the web font may arrive after the first draw
  return tex;
}

/** Wooden tub round the trunk, snow on its rim, the diocese name on the front. */
function TreeBase({ label }: { label: string }) {
  const tex = useMemo(() => plaque(label), [label]);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <group>
      <mesh position-y={BASE_H / 2}>
        <cylinderGeometry args={[BASE_R, BASE_R * 1.04, BASE_H, 40, 1, true]} />
        <meshStandardMaterial color="#8a5530" roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <mesh position-y={BASE_H - 0.05} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[BASE_R, 40]} />
        <meshStandardMaterial color="#3b2414" roughness={1} />
      </mesh>
      <mesh position-y={BASE_H} rotation-x={Math.PI / 2}>
        <torusGeometry args={[BASE_R, 0.07, 8, 48]} />
        <meshStandardMaterial color="#f4f8ff" roughness={1} />
      </mesh>
      <mesh position-y={0.04} rotation-x={Math.PI / 2}>
        <torusGeometry args={[BASE_R * 1.04, 0.04, 6, 48]} />
        <meshStandardMaterial color="#6a3d1f" roughness={0.9} />
      </mesh>
      {/* Curved board on the front: a slice of a slightly wider cylinder */}
      <mesh position-y={BASE_H / 2}>
        <cylinderGeometry args={[BASE_R * 1.05, BASE_R * 1.05, 0.34, 32, 1, true, -0.7, 1.4]} />
        <meshStandardMaterial map={tex} transparent roughness={0.5} />
      </mesh>
    </group>
  );
}

/** Lights that turn with the viewer, so whichever side of the tree faces the screen is lit from the front. */
function ViewerLights() {
  const rig = useRef<THREE.Group>(null);
  useFrame(({ camera }) => {
    if (rig.current) rig.current.rotation.y = Math.atan2(camera.position.x, camera.position.z);
  });
  return (
    <group ref={rig}>
      {/* Key light from the upper left, like the painting */}
      <directionalLight position={[-6, 10, 12]} intensity={2} color="#fff0d0" />
      {/* Fill straight from the viewer, a little above, so the front branches and ornaments show fully */}
      <directionalLight position={[0, 5, 12]} intensity={2.4} color="#fff6e8" />
      <directionalLight position={[6, 3, 10]} intensity={0.8} color="#e8f0ff" />
    </group>
  );
}

/** A diocese tree on its own, full screen, turning round the trunk, read-only. Client-only (WebGL). */
export default function TreeScene({ placed, label }: { placed: ItemKind[]; label: string }) {
  const orbit = useRef<Orbit>(null);
  const spotList = useMemo(() => spots(placed.length), [placed.length]);
  // shortcut: only the newest MAX_DRAWN items are drawn (each is its own model copy); instance them if dioceses go far past it.
  const tree = useMemo<TreeState>(() => {
    const from = Math.max(0, placed.length - MAX_DRAWN);
    return { v: 1, lights: true, color: "multi", items: placed.slice(from).map((k, i) => ({ k, a: from + i })) };
  }, [placed]);
  return (
    <NoGl fallback={null}>
    <Canvas camera={{ position: [0, 2.4, 7], fov: FOV }} dpr={[1, 2]} style={{ touchAction: "none" }}>
      {/* Sunny afternoon, lit from the upper left like the painting (same as the village by day) */}
      <hemisphereLight args={["#fff6e0", "#9a8060", 2.4]} />
      <ViewerLights />
      {/* Soft panels for metal and glass to reflect, so baubles shine; drawn here, nothing is downloaded */}
      <Environment resolution={128}>
        <Lightformer form="rect" intensity={3} position={[0, 3, 8]} scale={[10, 6, 1]} color="#fff4e0" />
        <Lightformer form="rect" intensity={1.5} position={[-8, 6, -2]} rotation-y={Math.PI / 2} scale={[8, 4, 1]} />
        <Lightformer form="ring" intensity={4} position={[5, 8, 6]} scale={2} color="#fff0d0" />
      </Environment>
      <Suspense fallback={null}>
        <ChristmasTree
          position={[0, 0, 0]}
          scale={1}
          state={tree}
          days={NO_DAYS}
          christmas={isChristmas()}
          night={false}
          editing={false}
          selected={-1}
          preview={null}
          sparkles
          spinnable={false}
          spotList={spotList}
          bulbs={0}
          glb={TREE_GLB}
          onApi={noop}
          onPick={noop}
          onTap={noop}
          onOrnamentDown={noop}
        />
        <TreeBase label={label} />
      </Suspense>
      <Controls orbit={orbit} />
    </Canvas>
    </NoGl>
  );
}
