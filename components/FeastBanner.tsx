"use client";

// Feast-day banner shown right after the splash on its day (Kerala date). Closable; shows again on the next fresh load.
import { useState } from "react";
import { now } from "@/lib/game/unlock";

const FEASTS: Record<string, { img: string; title: string; line: string }> = {
  "12-03": { img: "/feast/francis-xavier.webp", title: "Happy Feast!", line: "St. Francis Xavier, pray for us" },
};

// Fixed spots so server and browser agree; each sparkle twinkles on its own delay.
const SPARKS = [
  [8, 12, 0], [88, 8, 0.4], [16, 42, 1.1], [92, 36, 0.7], [6, 72, 1.5], [90, 66, 0.2],
  [30, 6, 0.9], [70, 14, 1.3], [24, 88, 0.5], [78, 90, 1.0], [50, 3, 1.7], [60, 80, 0.3],
];

export function FeastBanner() {
  const [open, setOpen] = useState(true);
  const feast = FEASTS[now().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(5)]; // "MM-DD" in Kerala
  if (!open || !feast) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={feast.line}
      onClick={() => setOpen(false)}
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[radial-gradient(circle_at_50%_40%,rgba(90,40,10,0.85),rgba(20,8,10,0.95))] p-4 backdrop-blur-sm animate-[rise_0.5s_ease-out]"
    >
      <div onClick={(e) => e.stopPropagation()} className="relative w-full max-w-sm animate-[levelup_0.6s_cubic-bezier(.2,1.4,.4,1)]">
        <div className="absolute inset-[8%] -z-10 rounded-full bg-[#ffd76a] opacity-60 blur-3xl animate-[glow_2.4s_ease-in-out_infinite]" aria-hidden />
        {/* eslint-disable-next-line @next/next/no-img-element -- local art with alpha */}
        <img src={feast.img} alt={feast.line} width={640} height={960} className="mx-auto max-h-[68vh] w-auto drop-shadow-[0_10px_30px_rgba(255,200,80,0.55)]" />
        {SPARKS.map(([x, y, d], i) => (
          <span
            key={i}
            aria-hidden
            className="pointer-events-none absolute text-[#fff3c4] drop-shadow-[0_0_6px_#ffd76a] animate-[twinkle_1.8s_ease-in-out_infinite]"
            style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s`, fontSize: i % 3 ? 18 : 28 }}
          >
            ✦
          </span>
        ))}
        <p className="mt-2 text-center font-display text-3xl font-black text-[#ffe9a8] drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)]">{feast.title}</p>
        <p className="text-center font-display text-lg font-bold text-white/90">{feast.line}</p>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close"
          className="absolute -top-2 right-0 grid size-11 place-items-center rounded-full border-2 border-[#ffd76a] bg-[#5a0c14] text-2xl font-black text-[#ffe9a8] shadow-lg"
        >
          ×
        </button>
      </div>
    </div>
  );
}
