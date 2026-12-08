"use client";

import { useEffect, useRef, useState } from "react";
import { useT } from "@/lib/i18n";
import { PRAYER_GAP_MS, PRAYER_TIMES } from "@/lib/treeShop";
import { redBtn } from "@/lib/ui";

/** Say the prayer PRAYER_TIMES times: Amen counts one, then waits PRAYER_GAP_MS so it cannot be tapped through. */
export function PrayerCount({ text, onDone }: { text: string[]; onDone: () => void }) {
  const { t } = useT();
  const [n, setN] = useState(0);
  const [wait, setWait] = useState(0); // whole seconds left before Amen works again

  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  // Refs, not state: two taps in one tick (before a re-render) must still count once and finish once.
  const count = useRef(0);
  const last = useRef(-Infinity);
  function amen() {
    const at = performance.now();
    if (count.current >= PRAYER_TIMES || at - last.current < PRAYER_GAP_MS) return;
    last.current = at;
    const next = ++count.current;
    setN(next);
    if (next >= PRAYER_TIMES) return onDone();
    setWait(Math.ceil(PRAYER_GAP_MS / 1000));
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border-2 border-[#e2c58a] bg-gradient-to-b from-[#fbecc8] to-[#f1d9a4] p-3 shadow-[inset_0_2px_6px_rgba(120,70,10,0.18)]">
      <p className="text-center font-display font-black text-crimson-dark">{t.taskPrayer}</p>
      <div className="rounded-xl border-2 border-dashed border-rim bg-white/60 p-3 text-center font-display text-lg leading-relaxed font-bold">
        {text.map((l) => (
          <p key={l}>{l}</p>
        ))}
      </div>
      <p className="text-center text-sm font-semibold text-ink-soft">{t.prayerHint}</p>
      <button type="button" disabled={wait > 0 || n >= PRAYER_TIMES} onClick={amen} className={`${redBtn} self-center`}>
        {t.amen} {n} / {PRAYER_TIMES}
        {wait > 0 && <span aria-hidden> · {wait}</span>}
      </button>
    </div>
  );
}
