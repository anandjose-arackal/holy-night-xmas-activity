"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BookIcon } from "@/components/day";
import { parseRef } from "@/lib/bibleStep";
import { huntTotals, type HuntView, type QuestionView } from "@/lib/hunt";
import type { useT } from "@/lib/i18n";
import { Art, emeraldBtn, parchBtn, scroll } from "./parts";

type T = ReturnType<typeof useT>["t"];
type Lang = ReturnType<typeof useT>["lang"];

/** Counts up to `to` over ~0.8 s; at once when motion is reduced. */
function useCount(to: number) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const ms = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 800;
    let raf = 0;
    const start = performance.now();
    const step = (at: number) => {
      const k = Math.min(1, (at - start) / ms);
      setN(Math.round(to * k * (2 - k)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return n;
}

/** The reader link for a reference ("Luke 2:4-7"), or null when the reader cannot open that book. */
const readerHref = (ref: string) => {
  const at = parseRef(ref);
  return at && `/bible/read?b=${at.b}&c=${at.c}&v=${at.verses[0]}-${at.verses[at.verses.length - 1]}`;
};

const Row = ({ k, v }: { k: string; v: React.ReactNode }) => (
  <div className="flex items-baseline justify-between gap-3 border-b border-[#E8B84C]/40 py-1.5 last:border-0">
    <dt className="text-sm text-[#573219]">{k}</dt>
    <dd className="text-right font-display font-bold">{v}</dd>
  </div>
);

/**
 * After Confirm. Right: the chest opens, light and sparks, the XP counts up. Wrong: an open Bible by a lantern,
 * gently: the point is learning the Word. Both show the answer, the reference and a short explanation.
 */
export function Result({ q, t, lang, next, onNext }: { q: QuestionView; t: T; lang: Lang; next: string; onNext: () => void }) {
  const right = q.picked === q.correct;
  const xp = useCount(q.xp ?? 0);
  const href = q.ref && readerHref(q.ref);
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="hunt-result" className="fixed inset-0 z-50 overflow-y-auto bg-[#10234B]/80 backdrop-blur-[3px]">
      <div className="mx-auto flex min-h-full w-full max-w-md flex-col items-center justify-center gap-3 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="relative flex h-44 w-full items-end justify-center">
          {right && (
            <span
              aria-hidden
              className="absolute top-1/2 left-1/2 size-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[conic-gradient(from_0deg,transparent_0_8%,rgba(248,218,145,0.55)_10%,transparent_14%_33%,rgba(248,218,145,0.55)_35%,transparent_39%_58%,rgba(248,218,145,0.55)_60%,transparent_64%_83%,rgba(248,218,145,0.55)_85%,transparent_89%)] [mask:radial-gradient(circle,black_20%,transparent_70%)] motion-safe:animate-[hunt-spin_14s_linear_infinite]"
            />
          )}
          {right ? (
            <Art name="chests/chest-open" size={170} className="relative motion-safe:animate-[hunt-pop_.6s_ease-out] drop-shadow-[0_0_30px_rgba(248,218,145,0.8)]" />
          ) : (
            <span className="relative flex items-end gap-1 motion-safe:animate-[hunt-pop_.6s_ease-out]">
              <Art name="decorations/lantern" size={84} className="drop-shadow-[0_0_24px_rgba(248,218,145,0.8)]" />
              <Art name="clues/scroll-open" size={170} />
            </span>
          )}
        </div>

        <h2 id="hunt-result" className="text-center font-display text-3xl font-black text-[#F8DA91] [text-shadow:0_2px_0_#460B16,0_0_18px_rgba(232,184,76,0.6)]">
          {right ? t.huntFound : t.huntLearn}
        </h2>
        <p className="font-display text-4xl font-black text-[#FFF0D0]" aria-label={`${q.xp ?? 0} XP`}>
          +{xp} <span className="text-2xl text-[#E8B84C]">XP</span>
        </p>

        <section className={`${scroll} w-full px-4 py-3`}>
          <dl>
            {!right && q.picked != null && <Row k={t.huntYourAnswer} v={<span className="text-[#B83232]">✕ {q.options[q.picked][lang]}</span>} />}
            {q.correct != null && <Row k={t.huntRightAnswer} v={<span className="text-[#278B46]">✓ {q.options[q.correct][lang]}</span>} />}
            <Row k={t.huntCluesUsed} v={`${q.revealed} / 5`} />
            <Row k={t.huntEarned} v={`${q.xp ?? 0} XP`} />
          </dl>
          {q.explain && (
            <p lang={lang} className="mt-2 leading-relaxed [:lang(ml)]:leading-[1.75]">
              {q.explain[lang]} <span className="font-display font-bold text-[#8B1425]">— {q.ref}</span>
            </p>
          )}
        </section>

        <button type="button" className={emeraldBtn} onClick={onNext} autoFocus>
          {next}
        </button>
        {href && (
          <Link href={href} className={parchBtn}>
            <BookIcon width={22} height={22} /> {t.huntReadVerse}
          </Link>
        )}
      </div>
    </div>
  );
}

/** The end of the journey: the royal chest and the totals. */
export function Finish({ hunt, t, lang }: { hunt: HuntView; t: T; lang: Lang }) {
  const s = huntTotals(hunt);
  const xp = useCount(s.xp);
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-3 py-4">
      <div className="relative flex h-48 w-full items-end justify-center">
        <span aria-hidden className="absolute bottom-0 left-1/2 size-64 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(248,218,145,0.6),transparent_65%)] motion-safe:animate-[glow_3s_ease-in-out_infinite]" />
        <Art name="chests/chest-royal" size={220} className="relative motion-safe:animate-[hunt-pop_.7s_ease-out]" />
      </div>
      <h1 className="text-center font-display text-3xl font-black text-[#F8DA91] [text-shadow:0_2px_0_#460B16]">{t.huntDone}</h1>
      <p lang={lang} className="text-center font-display text-lg text-[#FFF0D0]">{hunt.title[lang]}</p>
      <p className="font-display text-5xl font-black text-[#FFF0D0]" aria-label={`${s.xp} XP`}>
        {xp} <span className="text-2xl text-[#E8B84C]">/ {s.max} XP</span>
      </p>
      <section className={`${scroll} w-full px-4 py-3`}>
        <dl>
          <Row k={t.huntRight} v={`${s.right} / ${s.total}`} />
          <Row k={t.huntCluesUsed} v={s.clues} />
          <Row k={t.huntPerfect} v={s.perfect} />
        </dl>
      </section>
      <Link href="/home" className={emeraldBtn}>
        {t.huntHome}
      </Link>
      {/* shortcut: no achievement poster or share yet (phase 3, VerseShare-style 9:16 card) */}
    </div>
  );
}
