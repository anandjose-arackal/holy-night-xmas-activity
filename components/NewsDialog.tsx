"use client";

// "What's new" note shown right after the splash on its day (Kerala date), like the feast banner.
// Once per device: closing it remembers the date, so it does not come back on every page load.
import Link from "next/link";
import { useState } from "react";
import { now } from "@/lib/game/unlock";
import { useT } from "@/lib/i18n";
import { parch, redBtn } from "@/lib/ui";

const NEWS_DAYS = ["12-05"];

export function NewsDialog() {
  const { t } = useT();
  const day = now().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(5); // "MM-DD" in Kerala
  const key = `news-seen-${day}`;
  const [open, setOpen] = useState(() => NEWS_DAYS.includes(day) && !localStorage.getItem(key));
  if (!open) return null;
  const close = () => {
    localStorage.setItem(key, "1");
    setOpen(false);
  };
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="news-title" className="fixed inset-0 z-[90] flex items-center justify-center bg-black/55 p-4" onClick={close}>
      <section onClick={(e) => e.stopPropagation()} className={`${parch} flex max-h-[90vh] w-full max-w-sm flex-col gap-4 overflow-y-auto p-6 animate-[rise_.5s_ease-out] motion-reduce:animate-none`}>
        <h2 id="news-title" className="text-center font-display text-3xl font-black text-crimson-dark">{t.newsTitle}</h2>
        <div>
          <p className="font-display text-lg font-black text-crimson-dark">⭐ {t.pointsTitle}</p>
          <p className="leading-relaxed">{t.newsPoints}</p>
          <Link href="/children" onClick={close} className="mt-1 inline-block font-bold text-crimson underline underline-offset-4">
            {t.newsPointsGo} →
          </Link>
        </div>
        <div>
          <p className="font-display text-lg font-black text-crimson-dark">🔔 {t.newsHangTitle}</p>
          <p className="leading-relaxed">{t.newsHang}</p>
        </div>
        <button type="button" autoFocus className={`${redBtn} w-full`} onClick={close}>
          {t.newsGo}
        </button>
      </section>
    </div>
  );
}
