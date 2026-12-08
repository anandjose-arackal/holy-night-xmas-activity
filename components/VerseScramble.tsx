"use client";

import { useState } from "react";
import { useT } from "@/lib/i18n";
import type { Scramble } from "@/lib/quiz";

/** The verse cut into shuffled tiles; the child taps them in order. A right tap moves the tile up into the verse, a wrong one shakes. */
export function VerseScramble({ game, quoteRef, solved, onSolved }: { game: Scramble; quoteRef: string; solved: boolean; onSolved: () => void }) {
  const { t } = useT();
  const [placed, setPlaced] = useState<number[]>([]); // tile indexes, in the order tapped
  const [shake, setShake] = useState<number | null>(null);
  const [wrong, setWrong] = useState(false); // the hint stays until the next right tap
  const done = solved || placed.length === game.tiles.length;
  const line = solved ? game.tiles.map((_, i) => i) : placed;

  function tap(i: number) {
    // Same words on two tiles (a repeated "the"): either one is right.
    if (game.tiles[i] !== game.tiles[placed.length]) {
      setShake(i);
      setWrong(true);
      setTimeout(() => setShake(null), 400);
      return;
    }
    setWrong(false);
    const next = [...placed, i];
    setPlaced(next);
    if (next.length === game.tiles.length) onSolved();
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border-2 border-[#e2c58a] bg-gradient-to-b from-[#fbecc8] to-[#f1d9a4] p-3 shadow-[inset_0_2px_6px_rgba(120,70,10,0.18)]">
      <p className="text-center font-display font-black text-crimson-dark">{t.scrambleTitle}</p>
      <p className={`min-h-16 rounded-xl border-2 border-dashed p-2 font-display text-lg leading-relaxed ${done ? "border-[#2f7a3b] bg-[#dff3d8] text-[#2f7a3b]" : "border-rim bg-white/60"}`}>
        {line.map((i) => (
          <span key={i} className="mr-1.5 inline-block animate-[rise_.3s_ease-out] font-bold motion-reduce:animate-none">
            {game.tiles[i]}
          </span>
        ))}
        {!done && <span className="inline-block h-6 w-10 translate-y-1 rounded border-b-[3px] border-crimson" aria-hidden />}
      </p>
      <p className="-mt-2 text-right font-display text-sm font-semibold text-ink-soft">— {quoteRef}</p>
      {!done && (
        <div className="flex flex-wrap justify-center gap-2" role="group" aria-label={t.scrambleTitle}>
          {game.order.map((i) =>
            placed.includes(i) ? null : (
              <button
                key={i}
                type="button"
                onClick={() => tap(i)}
                className={`min-h-12 max-w-full rounded-2xl border-[3px] border-[#f5c542] bg-gradient-to-b from-[#fffaf0] to-[#f3dfae] px-4 font-display text-base leading-tight font-bold text-crimson-dark shadow-[0_3px_0_#c99a3b] [overflow-wrap:anywhere] transition active:scale-95 ${
                  shake === i ? "animate-[shake_.4s_ease-in-out] border-crimson motion-reduce:animate-none" : ""
                }`}
              >
                {game.tiles[i]}
              </button>
            ),
          )}
        </div>
      )}
      <p role="status" className="text-center text-sm font-bold empty:hidden">
        {done ? <span className="text-[#2f7a3b]">✓ {t.quizRight}</span> : wrong ? <span className="text-crimson-dark">{t.scrambleWrong}</span> : null}
      </p>
    </div>
  );
}
