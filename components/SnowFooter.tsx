"use client";

import { usePathname } from "next/navigation";
import { asset } from "@/lib/asset";

// Not on the villages, the activities path, the 3D tree, long reading or admin tables.
const HIDE = ["/play", "/calendar", "/tree", "/bible/read", "/admin", "/models", "/privacy"];
// Pages with the bottom tab bar (components/day.tsx TabBar, z-40): the village's lower part tucks behind it.
const TABBED = ["/home", "/day", "/treasure", "/leaderboard"];

/**
 * The snowy village with gifts and the church, stuck to the bottom of the screen on every day screen.
 * Pushed down past the screen edge (or behind the tab bar), so it looks cropped. Never takes a tap (pointer-events: none); pages keep room for it at their end (app/globals.css, components/hunt).
 */
export function SnowFooter() {
  const path = usePathname();
  if (HIDE.some((p) => path.startsWith(p))) return null;
  const tabbed = TABBED.some((p) => path.startsWith(p));
  return (
    <div
      aria-hidden
      className={`pointer-events-none fixed inset-x-0 z-30 flex justify-center ${tabbed ? "bottom-[calc(4.75rem+env(safe-area-inset-bottom)-min(100vw,42rem)*276/1400*0.6)]" : "bottom-[calc(min(100vw,42rem)*276/1400*-0.3)]"}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- a fixed decoration from public/ */}
      <img src={asset("/treasure-hunt/decorations/snow-village.webp")} alt="" width={1400} height={276} className="w-full max-w-2xl" />
    </div>
  );
}
