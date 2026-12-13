/* eslint-disable @next/next/no-img-element -- small local art with fixed sizes */
import type { ReactNode } from "react";
import { StarIcon } from "@/components/day";
import { asset } from "@/lib/asset";

// Bible Treasure Hunt look: midnight Bethlehem, ruby and gold, parchment. Art cut from the supplied sheets
// lives in public/treasure-hunt/<folder>/<name>.webp; every word on screen is HTML.

export const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k]));
export const art = (name: string) => asset(`/treasure-hunt/${name}.webp`);

export function Art({ name, size, className = "", alt = "" }: { name: string; size: number; className?: string; alt?: string }) {
  return <img src={art(name)} alt={alt} width={size} height={size} className={`h-auto object-contain ${className}`} style={{ width: size }} draggable={false} />;
}

/** Midnight Bethlehem behind every hunt screen, with a few slow gold sparks. */
export function HuntShell({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <main
      className={`relative isolate flex min-h-dvh flex-col px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] text-[#FFF0D0] ${className}`}
    >
      <div aria-hidden className="fixed inset-0 -z-10 bg-[#10234B]">
        <img src={asset("/bg/village-tall-night.webp")} alt="" className="size-full object-cover opacity-55" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#10234B]/70 via-[#10234B]/35 to-[#460B16]/85" />
        {SPARKS.map(([x, y, d], i) => (
          <span
            key={i}
            className="absolute size-1.5 rounded-full bg-[#F8DA91] shadow-[0_0_8px_2px_rgba(248,218,145,0.8)] motion-safe:animate-[twinkle_4s_ease-in-out_infinite] motion-reduce:opacity-40"
            style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }}
          />
        ))}
      </div>
      {/* Christmas garland across the top of every hunt screen */}
      <div aria-hidden className="pointer-events-none -mx-4 -mt-1 mb-1 flex justify-center">
        <img src={art("decorations/garland")} alt="" width={1400} height={349} className="w-full max-w-2xl drop-shadow-[0_6px_10px_rgba(0,0,0,0.45)]" />
      </div>
      {children}
      {/* Snowy village with gifts and the church along the bottom, after the content (never over a button) */}
      <div aria-hidden className="pointer-events-none -mx-4 -mb-4 mt-auto flex justify-center pt-4">
        <img src={art("decorations/snow-village")} alt="" width={1400} height={276} className="w-full max-w-3xl" />
      </div>
    </main>
  );
}
const SPARKS = [[8, 12, 0], [22, 30, 1.2], [78, 9, 2.1], [90, 34, 0.6], [60, 22, 3], [14, 58, 2.6], [86, 66, 1.7], [40, 8, 0.9]] as const;

/** Ruby button with a polished gold rim. */
export const rubyBtn =
  "inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-full border-[3px] border-[#E8B84C] bg-gradient-to-b from-[#b3222f] to-[#8B1425] px-6 py-2 text-center font-display text-xl font-black text-[#FFF0D0] shadow-[0_4px_0_#460B16,0_10px_24px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.35)] transition [text-shadow:0_2px_0_#460B16] active:translate-y-0.5 active:shadow-[0_2px_0_#460B16] disabled:opacity-45 disabled:active:translate-y-0";
/** Emerald button, for moving on. */
export const emeraldBtn =
  "inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-full border-[3px] border-[#E8B84C] bg-gradient-to-b from-[#0c7a50] to-[#075538] px-6 py-2 text-center font-display text-xl font-black text-[#FFF0D0] shadow-[0_4px_0_#03301f,0_10px_24px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.35)] transition active:translate-y-0.5 active:shadow-[0_2px_0_#03301f]";
/** Parchment button with a gold rim, for the quieter choice. */
export const parchBtn =
  "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border-[3px] border-[#E8B84C] bg-gradient-to-b from-[#FFF0D0] to-[#f1d9a2] px-5 py-2 text-center font-display text-lg font-bold text-[#532719] shadow-[0_3px_0_#b98a2e,0_8px_16px_rgba(0,0,0,0.25)] transition active:translate-y-0.5";
/** Parchment panel. */
export const scroll =
  "rounded-[1.5rem] border-[3px] border-[#E8B84C] bg-gradient-to-b from-[#FFF0D0] to-[#f3dcaa] text-[#532719] shadow-[0_10px_30px_rgba(0,0,0,0.4),inset_0_0_24px_rgba(160,110,40,0.18)]";
/** Round gold icon button (back, leaderboard). */
export const roundGold =
  "flex size-12 shrink-0 items-center justify-center rounded-full border-[3px] border-[#E8B84C] bg-gradient-to-b from-[#a51d2b] to-[#5e0d19] text-[#F8DA91] shadow-lg transition active:scale-95";

/** XP with a gold star. `live`: read the new value out when it changes (the available XP during a question). */
export function XpStar({ xp, live, label }: { xp: number | string; live?: boolean; label?: string }) {
  return (
    <span
      className="inline-flex min-h-10 items-center gap-1.5 rounded-full border-[3px] border-[#E8B84C] bg-gradient-to-b from-[#8B1425] to-[#460B16] px-3 font-display font-black whitespace-nowrap text-[#F8DA91] shadow-md"
      aria-live={live ? "polite" : undefined}
      aria-label={label}
    >
      <StarIcon width={20} height={20} fill="#E8B84C" stroke="#8a5a10" aria-hidden />
      <span key={xp} className="inline-block motion-safe:animate-[bump_.5s_ease-out]">{xp}</span> XP
    </span>
  );
}

/** Small gold stones along a path, one a question; done ones green, the current one ringed, a chest at the end. */
export function JourneyProgress({ total, at, done }: { total: number; at: number; done: number }) {
  return (
    <div className="flex min-w-0 flex-1 items-center" aria-hidden>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className="flex min-w-0 flex-1 items-center">
          <span
            className={`size-3 shrink-0 rounded-full border-2 ${
              i < done ? "border-[#E8B84C] bg-[#278B46]" : i === at ? "border-[#F8DA91] bg-[#E8B84C] ring-2 ring-[#F8DA91]/60" : "border-[#E8B84C]/70 bg-[#573219]"
            }`}
          />
          <span className={`h-1 flex-1 ${i < done ? "bg-[#278B46]" : "bg-[#573219]"}`} />
        </span>
      ))}
      <Art name="chests/chest-royal" size={30} className="-ml-1 shrink-0" />
    </div>
  );
}
