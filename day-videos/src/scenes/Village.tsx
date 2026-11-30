import { useGLTF, useTexture } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import { Suspense, useEffect, useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, FONT, getDay, LABELS, speechFrames, type Lang } from "../theme";
import { Pill, Voice } from "../ui";

// The app's village (components/world/World.tsx): the painted village, with each treasure's 3D model standing at
// its spot. Every treasure found so far is there; today's drops in from the sky.
type P = { day: number; lang: Lang };
const IN = 12;
const DROP = 24; // today's treasure starts falling
export const villageFrames = ({ day, lang }: P) => Math.max(DROP + 80, IN + speechFrames(day, lang, "crib") + 30);

const H = 20; // painting height in world units, as in World.tsx
const TALL = { aspect: 1330 / 1182, horizon: 0.35, depth: 4.4 }; // PAINTINGS.tall in lib/village/layout.ts
const W = TALL.aspect * H;
type V3 = [number, number, number];
/** A spot in the painting -> where to stand and how big to be (World.tsx place). */
const place = ([u, v]: number[], size = 1) => ({
  position: [(u - 0.5) * W, (0.5 - v) * H, v * 40 - 20] as V3,
  scale: Math.max(0.25, TALL.depth * (v - TALL.horizon)) * size,
});

function ownBox(o: THREE.Object3D) {
  const parent = o.parent;
  parent?.remove(o);
  o.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(o);
  parent?.add(o);
  return box;
}

/** One GLB scaled to `height` with its feet at 0, as VillageScene's Model does. */
function Model({ url, height, part }: { url: string; height: number; part: number | null }) {
  const { scene: whole } = useGLTF(staticFile(url));
  const scene = useMemo(() => {
    if (part === null) return whole;
    ownBox(whole);
    const meshes: THREE.Mesh[] = [];
    whole.traverse((o) => (o as THREE.Mesh).isMesh && meshes.push(o as THREE.Mesh));
    const m = meshes[part];
    return new THREE.Mesh(m.geometry.clone().applyMatrix4(m.matrixWorld), m.material);
  }, [whole, part]);
  const fit = useMemo(() => {
    const box = ownBox(scene);
    const s = height / (ownBox(whole).getSize(new THREE.Vector3()).y || 1);
    const c = box.getCenter(new THREE.Vector3());
    return { s, offset: [-c.x * s, -box.min.y * s, -c.z * s] as V3 };
  }, [scene, whole, height]);
  return (
    <group position={fit.offset} scale={fit.s}>
      <primitive object={scene} />
    </group>
  );
}

function Painting() {
  const tex = useTexture(staticFile("bg/village-tall.webp"), (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
  });
  return (
    <mesh position={[0, 0, -30]} scale={[W, H, 1]}>
      <planeGeometry />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  );
}

/** Holds the render until the painting and models have loaded. */
function Wait() {
  useEffect(() => {
    const h = delayRender("Loading the village");
    return () => continueRender(h);
  }, []);
  return null;
}

/** Draws once more after the models have loaded, before the frame is captured (the canvas only draws on frame changes). */
function Drawn() {
  const { advance } = useThree();
  const frame = useCurrentFrame();
  useLayoutEffect(() => {
    const h = delayRender("Drawing the village");
    requestAnimationFrame(() => {
      advance(performance.now());
      continueRender(h);
    });
  }, [advance, frame]);
  return null;
}

/** Fills the frame with the painting and drifts in toward today's treasure. */
function Camera({ at, zoomIn }: { at: V3; zoomIn: number }) {
  const { camera, size } = useThree();
  useLayoutEffect(() => {
    const cam = camera as THREE.OrthographicCamera;
    cam.zoom = (size.height / H) * (1 + zoomIn * 0.5);
    const halfW = size.width / cam.zoom / 2;
    const halfH = size.height / cam.zoom / 2;
    const clamp = (v: number, lim: number) => Math.min(Math.max(v, -lim), lim);
    cam.position.set(clamp(at[0], W / 2 - halfW), clamp(at[1] + 1.5, H / 2 - halfH), 100);
    cam.updateProjectionMatrix();
  }, [camera, size, at, zoomIn]);
  return null;
}

export const Village = ({ day, lang }: P) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const d = getDay(day);
  const found = Array.from({ length: day }, (_, i) => getDay(i + 1)).filter((x) => x.village);
  const today = d.village && place(d.village.spot, d.village.size);
  const fall = spring({ frame: frame - DROP, fps, config: { damping: 11, mass: 0.8 } });
  const landed = DROP + 14;
  const ring = interpolate(frame, [landed, landed + 30], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const zoomIn = interpolate(frame, [0, durationInFrames], [0, 1], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: C.night }}>
      <ThreeCanvas orthographic width={width} height={height} camera={{ position: [0, 0, 100], zoom: 20, near: 0.1, far: 300 }}>
        <Camera at={today?.position ?? [0, 0, 0]} zoomIn={zoomIn} />
        <hemisphereLight args={["#fff6e0", "#7a6040", 2.2]} />
        <directionalLight position={[-8, 12, 14]} intensity={2.4} color="#fff0d0" />
        <Suspense fallback={<Wait />}>
          <Painting />
          <Drawn />
          {found.map((x) => {
            const v = x.village!;
            const { position, scale } = place(v.spot, v.size);
            const isToday = x.day === day;
            const y = isToday ? position[1] + (1 - fall) * 14 : position[1];
            return (
              <group key={x.day} position={[position[0], y, position[2]]} scale={scale * (isToday ? 0.6 + fall * 0.4 : 1)}>
                <group rotation={[0.22, 0, 0]}>
                  <Model url={v.glb} height={v.height} part={v.part} />
                  {isToday && ring > 0 && (
                    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]} scale={0.6 + ring * 2.2}>
                      <ringGeometry args={[0.85, 1, 48]} />
                      <meshBasicMaterial color={C.gold} transparent opacity={1 - ring} toneMapped={false} />
                    </mesh>
                  )}
                </group>
              </group>
            );
          })}
        </Suspense>
      </ThreeCanvas>
      <Voice day={day} lang={lang} part="crib" from={IN} />
      <Sequence from={landed} layout="none">
        <Audio src={staticFile("sounds/shine.mp3")} volume={0.7} />
      </Sequence>
      <AbsoluteFill style={{ paddingTop: 230, alignItems: "center", gap: 20 }}>
        <Pill delay={IN}>{LABELS[lang].crib}</Pill>
        <div style={{ fontFamily: FONT.display, fontWeight: 900, fontSize: 64, color: C.cream, textShadow: "0 4px 18px rgba(0,0,0,0.7)", opacity: interpolate(frame, [landed, landed + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          {d[lang].treasure.name}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
