"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

// Light falling snow over the page. One canvas that never takes a tap (pointer-events: none).

const HIDE = ["/play", "/calendar", "/bible/read", "/admin"]; // the villages stay clear; long reading needs a clear page; admins copy table text
const FPS = 20; // slow snow moves 1–2 px a frame: smooth enough, a third of the work of 60 fps
const IDLE_MS = 2 * 60_000; // no touch, mouse, key or scroll this long: snow stops (saves battery) until the next one

type Flake = { x: number; y: number; r: number; v: number; ph: number };

export function Frost() {
  const path = usePathname();
  const hidden = HIDE.some((p) => path.startsWith(p));
  const ref = useRef<HTMLCanvasElement>(null);
  const [calm, setCalm] = useState(false);

  useEffect(() => {
    const q = matchMedia("(prefers-reduced-motion: reduce)");
    const set = () => setCalm(q.matches);
    set();
    q.addEventListener("change", set);
    return () => q.removeEventListener("change", set);
  }, []);

  useEffect(() => {
    const cv = ref.current;
    if (!cv || hidden || calm) return;
    const ctx = cv.getContext("2d")!;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    let w = 0;
    let h = 0;
    let flakes: Flake[] = [];
    const flake = (top: boolean): Flake => ({ x: Math.random() * w, y: top ? -5 : Math.random() * h, r: 1.2 + Math.random() * 2.3, v: 12 + Math.random() * 14, ph: Math.random() * 6 });

    const size = () => {
      w = innerWidth;
      h = innerHeight;
      cv.width = w * dpr;
      cv.height = h * dpr;
      flakes = Array.from({ length: Math.round(Math.min(90, (w * h) / 9000)) }, () => flake(false));
    };
    size();

    let raf = 0;
    let prev = performance.now();
    let awake = prev;
    const wake = () => {
      awake = performance.now();
      if (raf) return;
      prev = awake;
      raf = requestAnimationFrame(frame);
    };
    const frame = (now: number) => {
      if (now - awake > IDLE_MS) {
        ctx.clearRect(0, 0, cv.width, cv.height); // asleep: no flakes left hanging in the air
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(frame);
      const dt = (now - prev) / 1000;
      if (dt < 1 / FPS - 0.004) return; // the slack keeps 60 Hz screens at FPS, not FPS/2, despite frame jitter
      prev = now;
      if (dt > 2) return; // back from a hidden tab: no jump

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      for (const f of flakes) {
        f.y += f.v * dt;
        f.x += Math.sin(now / 1500 + f.ph) * 8 * dt;
        if (f.y > h + 5) Object.assign(f, flake(true));
        ctx.moveTo(f.x + f.r, f.y);
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.globalAlpha = 1;
    };
    raf = requestAnimationFrame(frame);

    addEventListener("resize", size);
    addEventListener("scroll", wake, { passive: true });
    addEventListener("keydown", wake);
    addEventListener("pointermove", wake, { passive: true });
    addEventListener("pointerdown", wake, { passive: true });
    addEventListener("touchmove", wake, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("resize", size);
      removeEventListener("scroll", wake);
      removeEventListener("keydown", wake);
      removeEventListener("pointermove", wake);
      removeEventListener("pointerdown", wake);
      removeEventListener("touchmove", wake);
    };
  }, [hidden, calm]);

  if (hidden || calm) return null;
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-40 h-full w-full" />;
}
