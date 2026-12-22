"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { BackIcon, Divider, roundBtn } from "@/components/day";
import { useConfetti } from "@/components/Game";
import { useXpPop } from "@/components/XpPop";
import { asset } from "@/lib/asset";
import { RELAY_XP } from "@/lib/game/xp";
import { useT } from "@/lib/i18n";
import { relayDone, relayOpen } from "@/lib/relay";
import { onePortionDay, readingMs, relayRange, relayState, type Relay } from "@/lib/relayRules";
import { play } from "@/lib/sound";
import { parch, redBtn, xpPill } from "@/lib/ui";
import { useChild } from "@/lib/useChild";
import { ReadAloud } from "./ReadAloud";

const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));

/** Bible reading relay: opening the page gives the child the next verses of the Bible, to read aloud. */
export default function RelayPage() {
  const { t } = useT();
  const ctx = useChild();
  const id = ctx?.child.id;
  const state = ctx && relayState(ctx.campaign);
  const [relay, setRelay] = useState<Relay | null>(null);
  const [finished, setFinished] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const xpPop = useXpPop();
  const confetti = useConfetti();

  const open = useCallback(async () => {
    if (!id) return;
    setFailed(false);
    setBusy(true);
    try {
      const r = await relayOpen(id);
      setRelay(r);
      setFinished(r.done);
      window.scrollTo({ top: 0 });
    } catch {
      setFailed(true);
    }
    setBusy(false);
  }, [id]);

  useEffect(() => {
    if (state === "open") open(); // eslint-disable-line react-hooks/set-state-in-effect -- opening the page is what assigns the verses
  }, [state, open]);

  async function finish() {
    setBusy(true);
    setFailed(false);
    try {
      const xp = await relayDone(id!);
      if (xp) xpPop.pop(`+${xp} XP`);
      play("bell");
      confetti.burst();
      setFinished(true);
    } catch {
      setFailed(true);
    }
    setBusy(false);
    window.scrollTo({ top: 0 }); // the thank-you, or the error, shows above the verses
  }

  const reading = relay && !finished;
  const shut = state === "soon" || state === "closed";

  return (
    <main className="relative isolate z-[31] flex min-h-dvh flex-col bg-[#101a3f] px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] text-ink">
      {/* z-[31]: this page brings its own scenery, so it covers the snowy village (SnowFooter, z-30) */}
      {/* The night over Bethlehem stays put while the page scrolls */}
      <div aria-hidden className="fixed inset-0 -z-10 bg-cover bg-top" style={{ backgroundImage: `linear-gradient(rgba(10,16,48,0.15), rgba(10,16,48,0.65)), url(${asset("/bg/village-tall-night.webp")})` }} />

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4">
        <header className="relative flex flex-col items-center gap-1 pt-1 text-center">
          <Link href="/home" aria-label={t.back} className={`${roundBtn} absolute top-0 left-0`}>
            <BackIcon width={24} height={24} strokeWidth={3} />
          </Link>
          {/* eslint-disable-next-line @next/next/no-img-element -- small local art */}
          <img src={asset("/treasures/star.webp")} alt="" width={84} height={84} className="drop-shadow-[0_0_22px_rgba(255,214,90,0.95)] motion-safe:animate-[glow_3s_ease-in-out_infinite]" />
          <h1 className="font-display text-3xl leading-tight font-black text-balance text-[#ffe7a3] [text-shadow:0_2px_0_#5a0e12,0_4px_12px_rgba(0,0,0,0.8)]">{t.relayTitle}</h1>
          <p className="max-w-xs leading-snug font-semibold text-balance text-white [text-shadow:0_1px_4px_rgba(0,0,0,0.9)]">{t.relayIntro}</p>
          <p className={`${xpPill} mt-1 min-h-10 text-sm whitespace-normal!`}>⭐ {fill(t.relayXpNote, { xp: RELAY_XP })}</p>
        </header>

        {/* Everyone's reading: the star walks to the manger */}
        {relay && (
          <section className="rounded-3xl border-2 border-[#f5c542]/70 bg-[#0d1536]/75 px-4 py-3 text-center text-white">
            <div className="flex items-center gap-2">
              <div role="progressbar" aria-label={t.relayTitle} aria-valuemin={0} aria-valuemax={100} aria-valuenow={relay.percent} className="relative mx-2 h-3 flex-1 rounded-full bg-white/20">
                <div className="h-full rounded-full bg-gradient-to-r from-[#b97a12] to-[#ffe48a]" style={{ width: `${relay.percent}%` }} />
                <span aria-hidden className="absolute top-1/2 -translate-1/2 text-2xl drop-shadow-[0_0_8px_#ffd65a]" style={{ left: `${relay.percent}%` }}>
                  ⭐
                </span>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element -- small local art */}
              <img src={asset("/treasures/manger.webp")} alt="" width={52} height={52} className="drop-shadow-[0_0_10px_rgba(255,214,90,0.8)]" />
            </div>
            <p className="text-sm font-semibold">
              {fill(t.relayPercent, { p: relay.percent })}
              {relay.round > 1 && <b className="block text-[#ffe48a]">🏆 {fill(t.relayRounds, { n: relay.round - 1 })}</b>}
            </p>
          </section>
        )}

        {shut && <p className={`${parch} p-6 text-center font-display text-xl font-bold text-balance text-crimson-dark`}>{state === "soon" ? t.relaySoon : t.relayClosed}</p>}

        {failed && (
          <div role="alert" className={`${parch} flex flex-col items-center gap-3 p-4 text-center font-semibold text-crimson-dark`}>
            {t.relayError}
            {!relay && (
              <button type="button" className={redBtn} onClick={open}>
                {t.retry}
              </button>
            )}
          </div>
        )}
        {!shut && !relay && !failed && <div className={`${parch} h-96 motion-safe:animate-pulse`} aria-busy="true" />}

        {relay && finished && (
          <section role="status" className={`${parch} flex flex-col items-center gap-4 p-6 text-center animate-[rise_.5s_ease-out] motion-reduce:animate-none`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- small local art */}
            <img src={asset("/treasures/trumpetAngel.webp")} alt="" width={150} height={150} className="drop-shadow-[0_0_18px_rgba(255,214,90,0.9)] motion-safe:animate-[hunt-pop_.6s_ease-out]" />
            <p className="font-display text-2xl leading-snug font-black text-balance text-crimson-dark">{fill(t.relayThanks, { ref: relayRange(relay.verses) })}</p>
            {relay.done || onePortionDay(ctx?.campaign) ? (
              <p className="font-semibold text-balance">{t.relayTomorrow}</p>
            ) : (
              <button type="button" className={`${redBtn} w-full`} disabled={busy} onClick={open}>
                📖 {t.relayNext}
              </button>
            )}
          </section>
        )}

        {/* The page of the Bible */}
        {reading && (
          <article lang="ml" className={`${parch} p-1.5 animate-[rise_.5s_ease-out] motion-reduce:animate-none`}>
            <div className="flex flex-col gap-2 rounded-[1.3rem] border-2 border-[#d9b45c] bg-[radial-gradient(circle_at_top,#fffdf5,#fbf0d3_70%)] px-4 py-5 text-xl leading-[1.8]">
              <h2 className="text-center font-display leading-tight font-black text-crimson-dark">
                <span className="block text-sm font-bold text-ink-soft">{t.relayYours}</span>
                <span className="text-3xl leading-snug">{relayRange(relay.verses)}</span>
              </h2>
              <Divider />
              {relay.verses.map((v, i) => (
                <div key={`${v.book}${v.chapter}:${v.verse}`}>
                  {i > 0 && v.chapter !== relay.verses[i - 1].chapter && (
                    <h3 className="mt-3 mb-1 text-center font-display text-2xl font-black text-crimson-dark">
                      {v.book} {v.chapter}
                    </h3>
                  )}
                  <p className="flex gap-3 border-b border-[#ecd6a6] py-2">
                    <span className="mt-1 flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-[#f5c542] bg-gradient-to-b from-[#d8333a] to-crimson-dark font-display text-sm font-bold text-white shadow">{v.verse}</span>
                    <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{v.text}</span>
                  </p>
                </div>
              ))}
            </div>
          </article>
        )}
        {reading && <div className="h-48 shrink-0" aria-hidden />}
      </div>

      {reading && <ReadAloud key={`${relay.round}-${relayRange(relay.verses)}`} requiredMs={readingMs(relay.verses)} busy={busy} onFinish={finish} t={t} />}
      {xpPop.node}
      {confetti.node}
    </main>
  );
}
