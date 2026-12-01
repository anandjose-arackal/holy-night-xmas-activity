"use client";

// Game feel shared by the home, village and treasure screens: confetti bursts, the village level badge,
// the level-up banner and the daily gift chest.

import { useCallback, useEffect, useState } from "react";
import { openChest } from "@/lib/data";
import { BADGES, wonBadges } from "@/lib/game/badges";
import { villageLevel, type Progress } from "@/lib/game/xp";
import { useT } from "@/lib/i18n";
import { play } from "@/lib/sound";
import { asset } from "@/lib/asset";
import { parch, redBtn } from "@/lib/ui";

const COLORS = ["#f5c542", "#d8333a", "#4cb84f", "#ffffff", "#7cc4f5", "#ffd75e"];

/** A burst of confetti from the middle of the screen. Render `node` once; call `burst()`. Nothing under reduced motion. */
export function useConfetti() {
  const [bursts, setBursts] = useState<number[]>([]);
  const burst = useCallback(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = Math.random();
    setBursts((b) => [...b, id]);
    setTimeout(() => setBursts((b) => b.filter((x) => x !== id)), 1800);
  }, []);
  const node = (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[80] overflow-hidden">
      {bursts.map((id) =>
        Array.from({ length: 40 }, (_, i) => {
          const a = (i / 40) * Math.PI * 2 + id;
          const r = 30 + ((i * 37) % 30); // vw
          return (
            <span
              key={`${id}-${i}`}
              className="absolute top-1/2 left-1/2 h-3 w-2 rounded-sm animate-[confetti_1.7s_cubic-bezier(.2,.7,.4,1)_forwards]"
              style={
                {
                  background: COLORS[i % COLORS.length],
                  "--x": `${Math.cos(a) * r}vw`,
                  "--y": `${Math.sin(a) * r * 0.8 - 10}vh`,
                  "--r": `${(i * 97) % 720}deg`,
                } as React.CSSProperties
              }
            />
          );
        }),
      )}
    </div>
  );
  return { burst, node };
}

/** "Lv 3" shield with a bar to the next level. `xp` is all XP earned (not the balance). */
export function LevelBadge({ xp, className = "" }: { xp: number; className?: string }) {
  const { t } = useT();
  const { level, to, progress } = villageLevel(xp);
  return (
    <span
      className={`inline-flex min-h-7 items-center gap-1.5 rounded-full border-[3px] border-[#f5c542] bg-gradient-to-b from-[#2f7a3b] to-[#164a26] py-0.5 pr-2 pl-1 font-display font-black text-white shadow ${className}`}
      aria-label={`${t.villageLevel} ${level}${to ? `, ${xp} / ${to} XP` : ""}`}
    >
      <span className="flex size-6 items-center justify-center rounded-full bg-[#f5c542] text-xs text-crimson-dark">{level}</span>
      <span aria-hidden className="h-2 w-12 overflow-hidden rounded-full bg-black/40">
        <span className="block h-full rounded-full bg-gradient-to-r from-[#ffd75e] to-[#f5c542] transition-[width] duration-700" style={{ width: `${Math.max(progress * 100, 6)}%` }} />
      </span>
    </span>
  );
}

/** Shows a "Level up!" banner once when the village level rises. The first visit only remembers the level. */
export function LevelUp({ childId, xp }: { childId: string; xp: number }) {
  const { t } = useT();
  const { level } = villageLevel(xp);
  const [shown, setShown] = useState<number | null>(null);
  const { burst, node } = useConfetti();
  useEffect(() => {
    const key = `level-${childId}`;
    const seen = Number(localStorage.getItem(key)) || 0;
    localStorage.setItem(key, String(Math.max(seen, level)));
    if (seen && level > seen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
      setShown(level);
      burst();
      play("shine");
    }
  }, [childId, level, burst]);
  if (shown == null) return node;
  return (
    <>
      {node}
      <div role="dialog" aria-modal="true" aria-labelledby="lvl-title" className="fixed inset-0 z-[75] flex items-center justify-center bg-black/55 p-4" onClick={() => setShown(null)}>
        <section className={`${parch} flex w-full max-w-xs flex-col items-center gap-3 p-6 text-center animate-[levelup_.6s_cubic-bezier(.2,1.6,.4,1)] motion-reduce:animate-none`}>
          <span className="flex size-24 items-center justify-center rounded-full border-[5px] border-[#f5c542] bg-gradient-to-b from-[#2f7a3b] to-[#164a26] font-display text-5xl font-black text-white shadow-[0_0_30px_rgba(255,214,90,0.9)]">
            {shown}
          </span>
          <h2 id="lvl-title" className="font-display text-3xl font-black text-crimson-dark">{t.levelUp}</h2>
          <p>{t.levelUpBody.replace("{n}", String(shown))}</p>
          <button type="button" autoFocus className={`${redBtn} w-full`} onClick={() => setShown(null)}>
            {t.yay}
          </button>
        </section>
      </div>
    </>
  );
}

/** A badge card: icon, name, what to do, and a bar towards the goal. */
export function BadgeTile({ icon, name, desc, n, goal }: { icon: string; name: string; desc: string; n: number; goal: number }) {
  const won = n >= goal;
  return (
    <li
      className={`flex flex-col items-center gap-1 rounded-2xl border-2 p-2 text-center ${won ? "border-[#f5c542] bg-gradient-to-b from-[#fff3c4] to-[#f7dc8f] shadow-[0_0_12px_rgba(255,214,90,0.6)]" : "border-[#e9d4a8] bg-[#efe1c2]"}`}
    >
      <span aria-hidden className={`text-4xl ${won ? "" : "opacity-40 grayscale"}`}>{icon}</span>
      <span className="font-display text-sm leading-tight font-bold text-ink">{name}</span>
      <span className="text-xs leading-snug text-ink-soft">{desc}</span>
      <span className="mt-auto flex w-full items-center gap-1 text-xs font-bold text-crimson-dark" aria-label={`${n} / ${goal}`}>
        <span aria-hidden className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/15">
          <span className="block h-full rounded-full bg-gradient-to-r from-[#ffd75e] to-[#e0a21a]" style={{ width: `${(n / goal) * 100}%` }} />
        </span>
        {won ? "✓" : `${n}/${goal}`}
      </span>
    </li>
  );
}

/** Shows each newly won badge once (with confetti). The first visit only remembers what is already won. */
export function NewBadges({ childId, prog }: { childId: string; prog: Progress }) {
  const { t, lang } = useT();
  const won = wonBadges(prog).join(",");
  const [queue, setQueue] = useState<string[]>([]);
  const { burst, node } = useConfetti();
  useEffect(() => {
    const key = `badges-${childId}`;
    const seen = localStorage.getItem(key);
    const now = won ? won.split(",") : [];
    localStorage.setItem(key, [...new Set([...(seen ? seen.split(",").filter(Boolean) : []), ...now])].join(","));
    if (seen == null) return;
    const fresh = now.filter((k) => !seen.split(",").includes(k));
    if (fresh.length) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
      setQueue(fresh);
      burst();
      play("shine2");
    }
  }, [childId, won, burst]);
  const b = BADGES.find((x) => x.key === queue[0]);
  if (!b) return node;
  return (
    <>
      {node}
      <div role="dialog" aria-modal="true" aria-labelledby="badge-title" className="fixed inset-0 z-[75] flex items-center justify-center bg-black/55 p-4" onClick={() => setQueue((q) => q.slice(1))}>
        <section className={`${parch} flex w-full max-w-xs flex-col items-center gap-2 p-6 text-center animate-[levelup_.6s_cubic-bezier(.2,1.6,.4,1)] motion-reduce:animate-none`}>
          <p className="font-display text-sm font-bold text-crimson-dark">— {t.badgeWon} —</p>
          <span aria-hidden className="text-7xl drop-shadow-[0_0_20px_rgba(255,214,90,0.9)]">{b.icon}</span>
          <h2 id="badge-title" className="font-display text-2xl font-black text-crimson-dark">{b.name}</h2>
          <p>{b.desc[lang]}</p>
          <button type="button" autoFocus className={`${redBtn} w-full`} onClick={() => setQueue((q) => q.slice(1))}>
            {t.yay}
          </button>
        </section>
      </div>
    </>
  );
}

/** Today's gift chest: tap to shake it open for 5-25 XP, once a day. */
export function DailyChest({ childId, opened, onOpened }: { childId: string; opened: number | undefined; onOpened: (xp: number) => void }) {
  const { t } = useT();
  const [state, setState] = useState<"idle" | "opening" | "error">("idle");
  const [won, setWon] = useState<number | null>(null);
  const { burst, node } = useConfetti();
  async function open() {
    setState("opening");
    play("bell");
    try {
      const [xp] = await Promise.all([openChest(childId), new Promise((r) => setTimeout(r, 900))]); // let it shake
      setWon(xp);
      setState("idle");
      if (xp > 0) {
        burst();
        play("shine");
        onOpened(xp);
      }
    } catch {
      setState("error");
    }
  }
  const done = opened != null || won != null;
  return (
    <section className={`${parch} flex items-center gap-3 px-4 py-3`}>
      {node}
      <button
        type="button"
        disabled={done || state === "opening"}
        onClick={open}
        aria-label={done ? t.chestOpened : t.openChest}
        className={`relative shrink-0 transition active:scale-90 ${state === "opening" ? "animate-[shake_.3s_ease-in-out_3]" : !done ? "animate-[wobble_2.4s_ease-in-out_infinite]" : "opacity-70 grayscale-[0.5]"} motion-reduce:animate-none`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- small local art */}
        <img src={asset("/treasures/gift.webp")} alt="" width={64} height={64} className="drop-shadow-[0_0_12px_rgba(255,214,90,0.9)]" />
        {!done && <span className="absolute -top-1 -right-1 size-4 animate-ping rounded-full bg-crimson motion-reduce:animate-none" />}
      </button>
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="font-display text-lg font-black text-crimson-dark">{t.dailyGift}</p>
        <p className="text-sm" role="status">
          {state === "error" ? t.error : won != null ? (won > 0 ? `+${won} XP!` : t.chestOpened) : opened != null ? `${t.chestOpened} · +${opened} XP` : t.chestHint}
        </p>
      </div>
      {!done && (
        <button type="button" className={`${redBtn} shrink-0 px-4`} disabled={state === "opening"} onClick={open}>
          {t.open}
        </button>
      )}
    </section>
  );
}
