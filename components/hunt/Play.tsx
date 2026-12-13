"use client";

import { useEffect, useRef, useState } from "react";
import { BackIcon } from "@/components/day";
import { CLUES, CLUE_COST, availableXp, type HuntView } from "@/lib/hunt";
import type { useT } from "@/lib/i18n";
import { Art, JourneyProgress, XpStar, fill, parchBtn, roundGold, rubyBtn, scroll } from "./parts";

type T = ReturnType<typeof useT>["t"];
type Lang = ReturnType<typeof useT>["lang"];
const LETTERS = ["A", "B", "C", "D"];

/**
 * One question: the parchment, five clue scrolls (the first open), four answers and a sticky Confirm.
 * Opening a clue asks first and costs 20 of this question's XP; open clues can be read again for free.
 * Correctness is never shown here: the server answers on Confirm.
 */
export function Play({
  hunt, q, t, lang, onBack, onReveal, onAnswer,
}: {
  hunt: HuntView; q: number; t: T; lang: Lang;
  onBack: () => void;
  onReveal: () => Promise<boolean>;
  onAnswer: (pick: number) => Promise<void>;
}) {
  const cur = hunt.questions[q];
  const [view, setView] = useState(cur.revealed - 1); // the clue shown below the scrolls
  const [pick, setPick] = useState<number | null>(null);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [turning, setTurning] = useState<number | null>(null); // the scroll the key is opening
  const dialog = useRef<HTMLDialogElement>(null);
  const xp = availableXp(cur.revealed);
  const done = hunt.questions.filter((x) => x.picked != null).length;

  useEffect(() => {
    const d = dialog.current;
    if (asking && d && !d.open) d.showModal();
    if (!asking && d?.open) d.close();
  }, [asking]);

  async function openClue() {
    if (busy) return; // a second tap while the first is on its way opens nothing more
    setBusy(true);
    setError(false);
    const next = cur.revealed;
    const ok = await onReveal();
    setAsking(false);
    setBusy(false);
    if (!ok) return setError(true);
    setTurning(next);
    setView(next);
    setTimeout(() => setTurning(null), matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 900);
  }

  async function confirm() {
    if (pick == null || busy) return;
    setBusy(true);
    setError(false);
    try {
      await onAnswer(pick);
    } catch {
      setError(true);
      setBusy(false);
    }
  }

  const clueText = cur.clues[view]?.[lang];

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-3 lg:max-w-5xl">
      {/* Compact header: back, question n of N with the path, XP still to win */}
      <header className="flex items-center gap-3">
        <button type="button" aria-label={t.back} onClick={onBack} className={roundGold}>
          <BackIcon width={24} height={24} strokeWidth={3} />
        </button>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="font-display text-sm font-bold text-[#F8DA91]">{fill(t.huntQ, { n: q + 1, total: hunt.total })}</p>
          <JourneyProgress total={hunt.total} at={q} done={done} />
        </div>
        <XpStar xp={xp} live label={fill(t.huntAvailable, { xp })} />
      </header>

      {/* Phone: question, clues, answers. Wide screens: question and answers left, clues right. */}
      <div className="flex flex-col gap-3 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-6">
          <section className={`${scroll} relative px-5 pt-5 pb-4 lg:col-start-1 lg:row-start-1`} aria-labelledby="hunt-q">
            <Art name="effects/star" size={44} className="absolute -top-5 -right-2 drop-shadow-[0_0_12px_rgba(248,218,145,0.9)]" />
            <h1 id="hunt-q" lang={lang} className="font-display text-[1.35rem] leading-snug font-black text-balance [:lang(ml)]:leading-[1.6]">
              {cur.text[lang]}
            </h1>
          </section>

          {/* Answers: a radio group; the choice can change until Confirm */}
          <div role="radiogroup" aria-labelledby="hunt-q" className="order-last flex flex-col gap-2 lg:order-none lg:col-start-1 lg:row-start-2">
            {cur.options.map((o, i) => {
              const on = pick === i;
              return (
                <button
                  key={i}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  disabled={busy}
                  onClick={() => setPick(i)}
                  className={`flex min-h-14 w-full items-center gap-3 rounded-2xl border-[3px] px-3 py-2 text-left transition active:scale-[0.99] ${
                    on
                      ? "border-[#F8DA91] bg-gradient-to-b from-[#1d3d7a] to-[#10234B] text-[#FFF0D0] shadow-[0_0_0_3px_rgba(232,184,76,0.45),0_6px_14px_rgba(0,0,0,0.35)]"
                      : "border-[#E8B84C] bg-gradient-to-b from-[#FFF0D0] to-[#f3dcaa] text-[#532719] shadow-[0_4px_10px_rgba(0,0,0,0.25)]"
                  }`}
                >
                  <span
                    aria-hidden
                    className={`flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-[#E8B84C] font-display font-black ${on ? "bg-[#E8B84C] text-[#10234B]" : "bg-[#8B1425] text-[#F8DA91]"}`}
                  >
                    {LETTERS[i]}
                  </span>
                  <span lang={lang} className="min-w-0 flex-1 font-display text-lg leading-snug font-bold [overflow-wrap:anywhere]">{o[lang]}</span>
                  <span aria-hidden className={`flex size-6 shrink-0 items-center justify-center rounded-full border-[3px] ${on ? "border-[#F8DA91]" : "border-[#b98a2e]"}`}>
                    {on && <span className="size-2.5 rounded-full bg-[#F8DA91]" />}
                  </span>
                </button>
              );
            })}
          </div>

        <section className="flex flex-col gap-2 lg:col-start-2 lg:row-span-2 lg:row-start-1" aria-label={fill(t.huntClue, { n: "" }).trim()}>
          <div className="flex items-end justify-between gap-1 px-1">
            {Array.from({ length: CLUES }, (_, i) => {
              const open = i < cur.revealed;
              const next = i === cur.revealed;
              return (
                <button
                  key={i}
                  type="button"
                  disabled={!open && !next}
                  aria-current={open && i === view ? "true" : undefined}
                  aria-label={open ? fill(t.huntClue, { n: i + 1 }) : fill(t.huntClueLocked, { n: i + 1 })}
                  onClick={() => (open ? setView(i) : setAsking(true))}
                  className={`relative flex min-h-16 min-w-12 flex-1 flex-col items-center justify-end rounded-2xl pb-1 transition ${
                    open && i === view ? "bg-[#F8DA91]/25 ring-[3px] ring-[#E8B84C]" : ""
                  } ${next ? "motion-safe:animate-[hunt-pulse_2s_ease-in-out_infinite]" : ""} ${!open && !next ? "opacity-70" : ""}`}
                >
                  <Art name={open ? "clues/scroll-done" : "clues/scroll-lock"} size={46} className={open ? "drop-shadow-[0_0_10px_rgba(248,218,145,0.7)]" : ""} />
                  {turning === i && (
                    <Art name="clues/key" size={34} className="absolute top-0 left-1/2 -ml-[17px] motion-safe:animate-[hunt-key_.9s_ease-out_forwards] motion-reduce:hidden" />
                  )}
                  <span className="font-display text-xs font-bold text-[#F8DA91]">{i + 1}</span>
                </button>
              );
            })}
          </div>

          <div key={view} className={`${scroll} relative px-4 py-3 motion-safe:animate-[rise_.35s_ease-out]`} aria-live="polite">
            <p className="font-display text-sm font-black text-[#8B1425]">{fill(t.huntClue, { n: view + 1 })}</p>
            <p lang={lang} className="text-lg leading-relaxed [:lang(ml)]:leading-[1.75]">{clueText}</p>
          </div>

          {cur.revealed < CLUES ? (
            <button type="button" onClick={() => setAsking(true)} disabled={busy} className={`${parchBtn} justify-between! px-4!`}>
              <span className="flex items-center gap-2">
                <Art name="clues/key" size={26} />
                {t.huntNextClue}
              </span>
              <span className="rounded-full bg-[#8B1425] px-2.5 py-0.5 font-display text-sm font-black text-[#F8DA91]">−{CLUE_COST} XP</span>
            </button>
          ) : (
            <p className="text-center font-display text-sm font-bold text-[#F8DA91]">{t.huntAllClues}</p>
          )}
        </section>
      </div>

      {error && <p role="alert" className="rounded-xl bg-[#B83232]/90 px-3 py-2 text-center font-semibold text-white">{t.huntError}</p>}
      <div className="h-20" aria-hidden />

      {/* Sticky confirm, clear of the phone's home bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 bg-gradient-to-t from-[#10234B] via-[#10234B]/85 to-transparent px-4 pt-6 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto w-full max-w-md lg:max-w-sm">
          <button type="button" className={rubyBtn} disabled={pick == null || busy} onClick={confirm}>
            {pick == null ? t.huntPick : t.huntSubmit}
          </button>
        </div>
      </div>

      {/* Ask before a clue costs XP. A native modal dialog: focus stays inside, Escape closes it. */}
      <dialog
        ref={dialog}
        onClose={() => setAsking(false)}
        aria-labelledby="hunt-unlock"
        className="m-auto w-[min(92vw,24rem)] rounded-[1.75rem] border-[3px] border-[#E8B84C] bg-gradient-to-b from-[#FFF0D0] to-[#f3dcaa] p-5 text-[#532719] shadow-2xl backdrop:bg-[#10234B]/70 backdrop:backdrop-blur-[2px]"
      >
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="relative h-24 w-40">
            <Art name="clues/scroll-locked" size={130} className="absolute bottom-0 left-1/2 -translate-x-1/2" />
            <Art name="clues/key" size={52} className="absolute -top-1 right-0 rotate-[30deg] drop-shadow-[0_0_12px_rgba(248,218,145,0.9)]" />
          </div>
          <h2 id="hunt-unlock" className="font-display text-2xl font-black text-[#8B1425]">{t.huntUnlockTitle}</h2>
          <p className="flex items-center gap-2 font-display text-xl font-black" aria-label={`${xp} XP → ${availableXp(cur.revealed + 1)} XP`}>
            <span>{xp} XP</span>
            <span aria-hidden className="text-[#8B1425]">→</span>
            <span className="text-[#8B1425]">{availableXp(cur.revealed + 1)} XP</span>
          </p>
          <p className="leading-relaxed">{t.huntUnlockNote}</p>
          <div className="grid w-full grid-cols-2 gap-2">
            <button type="button" className={parchBtn} onClick={() => setAsking(false)} autoFocus>
              {t.huntNo}
            </button>
            <button type="button" className={`${rubyBtn} min-h-12! px-3! text-lg!`} disabled={busy} onClick={openClue}>
              {t.huntOpen}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}

