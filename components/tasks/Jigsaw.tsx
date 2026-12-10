"use client";

import { useRef, useState } from "react";
import { useT } from "@/lib/i18n";
import { jigsawOrder } from "@/lib/dioceseTree";
import { play } from "@/lib/sound";
import { useConfetti } from "@/components/Game";

/** A 3×3 picture puzzle: tap one piece, then another, to swap them. `order[slot]` is the piece sitting in that slot. */
export function Jigsaw({ src, seed, onSolved }: { src: string; seed: number; onSolved: () => void }) {
  const { t } = useT();
  const [order, setOrder] = useState(() => jigsawOrder(seed));
  const [sel, setSel] = useState<number | null>(null);
  const { burst, node } = useConfetti();
  const done = order.every((p, i) => p === i);
  const solvedOnce = useRef(false); // two taps in one tick must not solve twice

  function tap(slot: number) {
    if (done || solvedOnce.current) return;
    if (sel === null) return setSel(slot);
    if (sel === slot) return setSel(null);
    const next = [...order];
    [next[sel], next[slot]] = [next[slot], next[sel]];
    setOrder(next);
    setSel(null);
    if (next.every((p, i) => p === i)) {
      solvedOnce.current = true;
      play("shine");
      burst();
      onSolved();
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border-2 border-[#e2c58a] bg-gradient-to-b from-[#fbecc8] to-[#f1d9a4] p-3 shadow-[inset_0_2px_6px_rgba(120,70,10,0.18)]">
      {node}
      <p className="text-center font-display font-black text-crimson-dark">{t.taskJigsaw}</p>
      <div className="mx-auto grid w-full max-w-72 grid-cols-3 gap-1" role="group" aria-label={t.taskJigsaw}>
        {order.map((p, slot) => (
          <button
            key={slot}
            type="button"
            aria-label={`Piece ${p + 1}`}
            aria-pressed={sel === slot}
            disabled={done}
            onClick={() => tap(slot)}
            className={`aspect-square rounded-lg border-[3px] bg-[length:300%_300%] bg-no-repeat transition active:scale-95 ${
              sel === slot ? "border-crimson ring-2 ring-[#f5c542]" : "border-[#f5c542]"
            }`}
            style={{ backgroundImage: `url(${src})`, backgroundPosition: `${(p % 3) * 50}% ${Math.floor(p / 3) * 50}%` }}
          />
        ))}
      </div>
      <p role="status" className="text-center text-sm font-bold empty:hidden">
        {done ? <span className="text-[#2f7a3b]">✓ {t.quizRight}</span> : <span className="text-ink-soft">{t.jigsawHint}</span>}
      </p>
    </div>
  );
}
