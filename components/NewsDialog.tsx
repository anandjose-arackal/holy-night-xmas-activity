"use client";

// Christmas thank-you note shown right after the splash, 25-31 December (Kerala date), like the feast banner.
// Once per device: closing it is remembered, so it does not come back on every page load.
import { useState } from "react";
import { now } from "@/lib/game/unlock";
import { ui } from "@/lib/i18n";
import { parch, redBtn } from "@/lib/ui";

const FROM = "2026-12-25";
const TO = "2026-12-31";
const KEY = "news-seen-christmas-thanks";

export function NewsDialog() {
  const t = ui.en; // English only, whatever the app's language
  const day = now().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }); // "YYYY-MM-DD" in Kerala
  const [open, setOpen] = useState(() => day >= FROM && day <= TO && !localStorage.getItem(KEY));
  if (!open) return null;
  const close = () => {
    localStorage.setItem(KEY, "1");
    setOpen(false);
  };
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="news-title" className="fixed inset-0 z-[90] flex items-center justify-center bg-black/55 p-4" onClick={close}>
      <section lang="en" onClick={(e) => e.stopPropagation()} className={`${parch} flex max-h-[90vh] w-full max-w-sm flex-col gap-4 overflow-y-auto p-6 text-center animate-[rise_.5s_ease-out] motion-reduce:animate-none`}>
        <h2 id="news-title" className="font-display text-3xl font-black text-crimson-dark">🌟 {t.christmasTitle}</h2>
        <p className="leading-relaxed font-semibold whitespace-pre-line">🙏 {t.christmasThanks}</p>
        <button type="button" autoFocus className={`${redBtn} w-full`} onClick={close}>
          {t.newsGo}
        </button>
      </section>
    </div>
  );
}
