"use client";

import Link from "next/link";
import { BackIcon, TrophyIcon } from "@/components/day";
import { availableXp, huntTotals, type HuntView } from "@/lib/hunt";
import type { useT } from "@/lib/i18n";
import { Art, XpStar, emeraldBtn, fill, parchBtn, roundGold, rubyBtn, scroll } from "./parts";

type T = ReturnType<typeof useT>["t"];
type Lang = ReturnType<typeof useT>["lang"];

/** Title over a ruby ribbon, the Malayalam subtitle on parchment below it. */
function Title({ t }: { t: T }) {
  return (
    <div className="flex flex-col items-center text-center">
      <p className="font-display text-lg font-bold text-[#F8DA91] italic">Holy Night</p>
      <h1 className="mt-1 rounded-2xl border-[3px] border-[#E8B84C] bg-gradient-to-b from-[#b3222f] to-[#8B1425] px-6 py-2 font-display text-[clamp(1.6rem,8vw,2.4rem)] leading-tight font-black text-[#F8DA91] shadow-[0_8px_20px_rgba(0,0,0,0.4)] [text-shadow:0_2px_0_#460B16]">
        {t.huntTitle}
      </h1>
      <p lang="ml" className="relative z-10 -mt-2 rounded-full border-[3px] border-[#E8B84C] bg-gradient-to-b from-[#FFF0D0] to-[#f3dcaa] px-5 py-1 font-display text-xl font-black text-[#8B1425] shadow-md">
        വചനനിധി തേടി
      </p>
    </div>
  );
}

/** While the challenge loads: the star, the glowing chest and a gold bar. No wait beyond the load itself. */
export function Splash({ t }: { t: T }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-6" aria-busy="true">
      <Title t={t} />
      <p className="text-center font-display text-[#FFF0D0]/90 italic">{t.huntTagline}</p>
      <Art name="chests/chest-open" size={190} className="drop-shadow-[0_0_40px_rgba(248,218,145,0.7)]" />
      <div className="flex w-56 flex-col items-center gap-2">
        <p className="font-display font-bold text-[#F8DA91]">{t.huntLoading}</p>
        <div className="h-3 w-full overflow-hidden rounded-full border-2 border-[#E8B84C] bg-[#460B16]">
          <div className="h-full w-2/5 rounded-full bg-gradient-to-r from-[#E8B84C] to-[#F8DA91] motion-safe:animate-[hunt-load_1.2s_ease-in-out_infinite]" />
        </div>
      </div>
    </div>
  );
}

/** The entry: the chest under the Bethlehem sky, today's challenge, and Start (or Continue, or the results). */
export function Lobby({
  hunt, t, lang, xp, name, onStart, onHow,
}: { hunt: HuntView | null; t: T; lang: Lang; xp: number | null; name: string; onStart: () => void; onHow: () => void }) {
  const s = hunt && huntTotals(hunt);
  const started = !!hunt && hunt.questions.some((q) => q.picked != null || q.revealed > 1);
  const waiting = !!s && s.answered === s.opened && s.opened < s.total; // today's question is done; the next opens tomorrow
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4">
      <header className="flex items-center gap-2">
        <Link href="/home" aria-label={t.back} className={roundGold}>
          <BackIcon width={24} height={24} strokeWidth={3} />
        </Link>
        <p className="min-w-0 flex-1 truncate font-display font-bold text-[#FFF0D0]">{name}</p>
        {xp != null && <XpStar xp={xp} />}
        <Link href="/leaderboard" aria-label={t.leaderboard} className={roundGold}>
          <TrophyIcon width={22} height={22} />
        </Link>
      </header>

      <Title t={t} />
      <p className="-mt-1 text-center font-display text-[#FFF0D0]/90 italic">{t.huntTagline}</p>

      <div className="relative flex h-44 items-end justify-center">
        <Art name="effects/star" size={70} className="absolute top-0 right-6 drop-shadow-[0_0_18px_rgba(248,218,145,0.9)]" />
        <Art name="decorations/lantern" size={70} className="absolute bottom-0 left-2" />
        <span aria-hidden className="absolute bottom-2 left-1/2 size-56 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(248,218,145,0.55),transparent_65%)] motion-safe:animate-[glow_3s_ease-in-out_infinite]" />
        <Art name={s && s.answered === s.total ? "chests/chest-open" : "chests/chest-closed"} size={180} className="relative" />
      </div>

      {hunt && s ? (
        <section className={`${scroll} flex flex-col gap-3 px-4 py-4`} aria-labelledby="hunt-today">
          <div className="text-center">
            <p className="font-display text-sm font-bold text-[#8B1425]">{t.huntToday}</p>
            <h2 id="hunt-today" lang={lang} className="font-display text-xl leading-snug font-black">{hunt.title[lang]}</h2>
            <p className="text-sm text-[#573219]">{t.huntDaily}</p>
          </div>
          <dl className="grid grid-cols-3 gap-2 text-center">
            {[
              [t.huntQuestions, s.total],
              [t.huntMaxXp, `${s.max} XP`],
              [t.huntYourXp, `${s.xp} XP`],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl border-2 border-[#E8B84C]/60 bg-[#FFF0D0]/70 px-1 py-2">
                <dt className="text-xs text-[#573219]">{k}</dt>
                <dd className="font-display text-lg font-black text-[#8B1425]">{v}</dd>
              </div>
            ))}
          </dl>
          {s.answered > 0 && (
            <p className="text-center text-sm font-semibold">
              {fill(t.huntQ, { n: s.answered, total: s.total })} · {fill(t.huntRightN, { n: s.right })}
            </p>
          )}
          <button type="button" className={s.answered === s.total ? emeraldBtn : rubyBtn} onClick={onStart} disabled={waiting}>
            {s.answered === s.total ? t.huntResults : waiting ? t.huntTomorrow : started ? t.huntResume : t.huntStart}
          </button>
          <button type="button" className={parchBtn} onClick={onHow}>
            {t.huntHow}
          </button>
        </section>
      ) : (
        <section className={`${scroll} px-4 py-5 text-center font-display text-lg font-bold`}>{t.huntNone}</section>
      )}
    </div>
  );
}

/** Three steps, and the five chests getting smaller as clues are opened: 100, 80, 60, 40, 20. */
export function HowTo({ t, onGo, onBack }: { t: T; onGo: () => void; onBack: () => void }) {
  const steps: [string, string][] = [
    ["clues/scroll-open", t.huntHow1],
    ["clues/key", t.huntHow2],
    ["chests/chest-open", t.huntHow3],
  ];
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4">
      <header className="flex items-center gap-3">
        <button type="button" aria-label={t.back} onClick={onBack} className={roundGold}>
          <BackIcon width={24} height={24} strokeWidth={3} />
        </button>
        <h1 className="flex-1 text-center font-display text-2xl font-black text-[#F8DA91] [text-shadow:0_2px_0_#460B16]">{t.huntHow}</h1>
        <span className="size-12" aria-hidden />
      </header>
      <ol className="flex flex-col gap-3">
        {steps.map(([img, text], i) => (
          <li key={i} className={`${scroll} flex items-center gap-3 px-3 py-3`}>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-[#E8B84C] bg-[#8B1425] font-display font-black text-[#F8DA91]">{i + 1}</span>
            <span className="min-w-0 flex-1 font-display text-lg leading-snug font-bold">{text}</span>
            <Art name={img} size={64} />
          </li>
        ))}
      </ol>
      <section className={`${scroll} flex flex-col gap-2 px-3 py-4`} aria-labelledby="hunt-fewer">
        <h2 id="hunt-fewer" className="text-center font-display text-xl font-black text-[#8B1425]">{t.huntHowFewer}</h2>
        <ol className="flex items-end justify-between">
          {[1, 2, 3, 4, 5].map((n) => (
            <li key={n} className="flex flex-col items-center gap-0.5">
              <Art name="chests/chest-open" size={76 - (n - 1) * 11} />
              <span className="font-display text-base font-black text-[#8B1425]">{availableXp(n)}</span>
              <span className="text-xs text-[#573219]">{fill(t.huntHowClues, { n })}</span>
            </li>
          ))}
        </ol>
      </section>
      <button type="button" className={rubyBtn} onClick={onGo}>
        {t.huntHowGo}
      </button>
    </div>
  );
}
