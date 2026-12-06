"use client";

import Link from "next/link";
import { useState } from "react";
import { BackIcon, roundBtn } from "@/components/day";
import { useConfetti } from "@/components/Game";
import { FEAST_DATE, FEAST_QUIZ, streakXp } from "@/content/feastQuiz";
import { recordFeastQuiz } from "@/lib/data";
import { localDate, now } from "@/lib/game/unlock";
import { useT } from "@/lib/i18n";
import { play } from "@/lib/sound";
import { parch, redBtn } from "@/lib/ui";
import { useChild } from "@/lib/useChild";

const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k]));

/** The St. Nicholas feast quiz (6 December): six questions, one at a time; a run of right answers pays more. */
export default function FeastQuiz() {
  const { t, lang } = useT();
  const ctx = useChild();
  const confetti = useConfetti();
  const [step, setStep] = useState(-1); // -1 intro, 0-5 a question, 6 the result
  const [picks, setPicks] = useState<number[]>([]);
  const [paid, setPaid] = useState<number | "error" | null>(null);

  const right = picks.map((p, i) => p === FEAST_QUIZ[i].answer);
  const xps = streakXp(right);
  const total = xps.reduce((a, b) => a + b, 0);
  const run = right.length - (right.lastIndexOf(false) + 1);

  const restart = () => {
    setPicks([]);
    setPaid(null);
    setStep(0);
  };
  const pick = (o: number) => {
    if (picks.length > step) return; // answered already
    const ok = o === FEAST_QUIZ[step].answer;
    play(ok ? "shine" : "bell", ok ? 0.8 : 0.4);
    setPicks([...picks, o]);
  };
  const next = async () => {
    if (step < FEAST_QUIZ.length - 1) return setStep(step + 1);
    setStep(FEAST_QUIZ.length);
    if (total > 0) confetti.burst();
    try {
      setPaid(await recordFeastQuiz(ctx!.child.id, total));
    } catch {
      setPaid("error");
    }
  };

  const feastDay = !!ctx && localDate(now(), "Asia/Kolkata").slice(5) === FEAST_DATE; // after ctx: no clock read during prerender
  const q = FEAST_QUIZ[step];
  const answered = picks.length > step;

  return (
    <main className="day-bg flex min-h-dvh flex-col px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] text-ink">
      {confetti.node}
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4">
        <header className="relative min-h-12">
          <Link href="/home" aria-label={t.back} className={`${roundBtn} absolute top-1 left-0 z-30`}>
            <BackIcon width={24} height={24} strokeWidth={3} />
          </Link>
        </header>

        {ctx && (
          <section className={`${parch} flex flex-col gap-4 p-5`} aria-live="polite">
            <h1 className="text-center font-display text-2xl font-black text-crimson-dark">🎁 {t.feastQuizTitle}</h1>
            <p className="-mt-3 text-center text-sm font-semibold text-ink-soft">
              {fill(t.feastPlayer, { name: ctx.child.nickname })} ·{" "}
              <Link href="/children" className="font-bold text-crimson underline underline-offset-4">{t.feastSwitch}</Link>
            </p>

            {!feastDay ? (
              <>
                <p className="text-center leading-relaxed">{t.feastClosed}</p>
                <Link href="/home" className={`${redBtn} w-full`}>{t.home}</Link>
              </>
            ) : step < 0 ? (
              <>
                <p className="leading-relaxed">{t.feastQuizIntro}</p>
                <button type="button" autoFocus className={`${redBtn} w-full`} onClick={() => setStep(0)}>
                  {t.feastStart}
                </button>
              </>
            ) : q ? (
              <>
                <div className="flex items-center justify-between text-sm font-bold text-ink-soft">
                  <span>{fill(t.feastQ, { n: step + 1, total: FEAST_QUIZ.length })}</span>
                  <span className="text-crimson-dark">
                    {run > 0 && `🔥 ${fill(t.feastRun, { n: run })} · `}★ {total} XP
                  </span>
                </div>
                <p className="font-display text-xl font-bold leading-snug">{q[lang].q}</p>
                <div className="flex flex-col gap-2.5">
                  {q[lang].options.map((o, i) => {
                    const mark = !answered ? "" : i === q.answer ? "border-[#2f7a3b] bg-[#dff3d8] text-[#2f7a3b]" : i === picks[step] ? "border-crimson bg-[#fbe0e0] text-crimson-dark" : "opacity-50";
                    return (
                      <button
                        key={o}
                        type="button"
                        disabled={answered}
                        onClick={() => pick(i)}
                        className={`min-h-13 rounded-2xl border-[3px] border-[#e4cfa4] bg-[#fffaf0] px-4 py-2 text-left font-display text-lg font-bold transition active:scale-[0.98] ${mark}`}
                      >
                        {o}
                      </button>
                    );
                  })}
                </div>
                {answered && (
                  <>
                    <p className={`text-center font-display text-lg font-black ${right[step] ? "text-[#2f7a3b]" : "text-crimson-dark"}`}>
                      {right[step] ? fill(t.feastRight, { xp: xps[step] }) : fill(t.feastWrong, { a: q[lang].options[q.answer] })}
                    </p>
                    <button type="button" autoFocus className={`${redBtn} w-full`} onClick={next}>
                      {t.feastNext}
                    </button>
                  </>
                )}
              </>
            ) : (
              <>
                <p className="text-center font-display text-3xl font-black text-crimson-dark">{fill(t.feastDone, { xp: total })}</p>
                <p className="text-center text-2xl" aria-hidden>
                  {right.map((r) => (r ? "⭐" : "▫️")).join(" ")}
                </p>
                {paid === "error" ? (
                  <p className="text-center font-semibold text-crimson-dark">{t.error}</p>
                ) : (
                  paid !== null && total > 0 && <p className="text-center font-semibold">{paid > 0 ? t.feastSaved : t.feastAlready}</p>
                )}
                {paid === "error" ? (
                  <button type="button" className={`${redBtn} w-full`} onClick={next}>
                    {t.retry}
                  </button>
                ) : (
                  <button type="button" className={`${redBtn} w-full`} onClick={restart}>
                    {t.feastAgain}
                  </button>
                )}
                <Link href="/home" className="text-center font-bold text-crimson underline underline-offset-4">
                  {t.home}
                </Link>
              </>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
