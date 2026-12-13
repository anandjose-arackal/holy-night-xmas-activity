"use client";

import { useEffect, useState } from "react";
import { useConfetti } from "@/components/Game";
import { Finish, Result } from "@/components/hunt/Overlays";
import { HowTo, Lobby, Splash } from "@/components/hunt/Lobby";
import { Play } from "@/components/hunt/Play";
import { HuntShell, emeraldBtn } from "@/components/hunt/parts";
import { huntCall, loadProgress } from "@/lib/data";
import { balance } from "@/lib/game/xp";
import type { HuntView } from "@/lib/hunt";
import { useT } from "@/lib/i18n";
import { play } from "@/lib/sound";
import { useChild } from "@/lib/useChild";

type Phase = "lobby" | "how" | "play" | "done";
const allAnswered = (h: HuntView) => h.questions.length === h.total && h.questions.every((q) => q.picked != null);
const PLAYING = "hunt-playing"; // a reload mid-journey goes back to the question, not the lobby

/**
 * Bible Treasure Hunt (വചനനിധി തേടി): lobby, how to play, one question at a time, the result, the end.
 * The server (app/api/hunt) keeps the answers, the clues opened and the answers given, so a reload resumes
 * where the player was and costs nothing again. One screen, its phase in state.
 */
export default function HuntPage() {
  const { t, lang } = useT();
  const ctx = useChild();
  const confetti = useConfetti();
  const [hunt, setHunt] = useState<HuntView | null | undefined>(undefined); // undefined: loading
  const [error, setError] = useState(false);
  const [phase, setPhase] = useState<Phase>("lobby");
  const [result, setResult] = useState<number | null>(null); // the question just answered
  const [xp, setXp] = useState<number | null>(null);
  const [back, setBack] = useState<number | null>(null); // opened from a day's Read step (/hunt?back=16): return there after
  const child = ctx?.child;

  async function load() {
    if (!child) return;
    setError(false);
    try {
      const h = await huntCall(child.id, "state");
      setHunt(h);
      const open = h?.questions.some((q) => q.picked == null);
      const from = Number(new URLSearchParams(location.search).get("back")) || null;
      setBack(from);
      if (h && (from || sessionStorage.getItem(PLAYING) === h.id) && (open || allAnswered(h))) setPhase(open ? "play" : "done");
    } catch {
      setError(true);
    }
  }
  useEffect(() => {
    load(); // eslint-disable-line react-hooks/set-state-in-effect -- loads from the server once the child is known
    if (child) loadProgress(child).then((p) => setXp(balance(p)), () => {});
  }, [child]); // eslint-disable-line react-hooks/exhaustive-deps -- load reads only child

  const next = hunt ? hunt.questions.findIndex((q) => q.picked == null) : -1;
  const go = (p: Phase) => {
    if (hunt) {
      if (p === "play" || p === "done") sessionStorage.setItem(PLAYING, hunt.id);
      else sessionStorage.removeItem(PLAYING);
    }
    setPhase(p);
    window.scrollTo({ top: 0 });
  };
  const start = () => (next >= 0 ? go("play") : hunt && allAnswered(hunt) && go("done"));

  if (error && hunt === undefined)
    return (
      <HuntShell>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 text-center">
          <p role="alert" className="font-display text-lg font-bold">{t.huntError}</p>
          <button type="button" className={emeraldBtn} onClick={load}>{t.huntRetry}</button>
        </div>
      </HuntShell>
    );
  if (!ctx || hunt === undefined) return <HuntShell><Splash t={t} /></HuntShell>;

  const answered = result != null && hunt ? hunt.questions[result] : null;
  // From a day page: go back once that day's own question is answered (earlier missed ones come first, in order).
  const home = back != null && hunt && hunt.questions[back - hunt.day]?.picked != null;
  return (
    <HuntShell>
      {process.env.NODE_ENV !== "production" && hunt && <TestDays total={hunt.total} onReset={() => huntCall(ctx.child.id, "reset", hunt.id)} />}
      {phase === "lobby" || !hunt ? (
        <Lobby hunt={hunt} t={t} lang={lang} xp={xp} name={ctx.child.nickname} onStart={start} onHow={() => go("how")} />
      ) : phase === "how" ? (
        <HowTo t={t} onBack={() => go("lobby")} onGo={start} />
      ) : phase === "done" || next < 0 ? (
        answered ? null : allAnswered(hunt) ? (
          <Finish hunt={hunt} t={t} lang={lang} />
        ) : (
          // today's question answered, the next opens tomorrow
          <Lobby hunt={hunt} t={t} lang={lang} xp={xp} name={ctx.child.nickname} onStart={start} onHow={() => go("how")} />
        )
      ) : (
        <Play
          key={`${next}`}
          hunt={hunt}
          q={next}
          t={t}
          lang={lang}
          onBack={() => go("lobby")}
          onReveal={async () => {
            try {
              setHunt(await huntCall(ctx.child.id, "reveal", hunt.id, next));
              play("shimmer", 0.5);
              return true;
            } catch {
              return false;
            }
          }}
          onAnswer={async (pick) => {
            const h = await huntCall(ctx.child.id, "answer", hunt.id, next, pick);
            if (!h) throw new Error("no hunt");
            const q = h.questions[next];
            setHunt(h);
            setResult(next);
            if (q.picked === q.correct) {
              confetti.burst();
              play("shine");
              setXp((x) => (x == null ? x : x + (q.xp ?? 0)));
            }
          }}
        />
      )}
      {answered && (
        <Result
          q={answered}
          t={t}
          lang={lang}
          next={
            home ? t.huntToPrayer
            : allAnswered(hunt!) ? t.huntResults
            : hunt!.questions.some((q) => q.picked == null) ? (answered.picked === answered.correct ? t.huntNextQ : t.huntContinue)
            : t.huntDoneToday // nothing more open today: never promise a next question
          }
          onNext={() => {
            // Back to the day: "I read it", then the prayer and the activity. A full load so the day page sees the answer.
            if (home) return location.assign(`/day/${back}?step=read`); // eslint-disable-line @next/next/no-location-assign-relative-destination -- see above
            setResult(null);
            if (allAnswered(hunt!)) go("done");
            else if (hunt!.questions.every((q) => q.picked != null)) go("lobby");
            window.scrollTo({ top: 0 });
          }}
        />
      )}
      {confetti.node}
    </HuntShell>
  );
}

/** Development only: play the hunt as on each of its days (app/api/hunt reads ?day=), and start again from nothing (demo mode). */
function TestDays({ total, onReset }: { total: number; onReset: () => Promise<unknown> }) {
  const day = Number(new URLSearchParams(location.search).get("day")) || null;
  return (
    <nav aria-label="Test days" className="mx-auto mb-2 flex w-full max-w-md flex-wrap items-center justify-center gap-1 rounded-full bg-black/70 px-2 py-1 font-mono text-xs text-white">
      <span>test day</span>
      {Array.from({ length: total }, (_, i) => (
        <a key={i} href={`/hunt?day=${i + 1}`} className={`flex size-7 items-center justify-center rounded-full ${day === i + 1 ? "bg-[#E8B84C] text-black" : "bg-white/15"}`}>
          {i + 1}
        </a>
      ))}
      <a href="/hunt" className={`rounded-full px-2 py-1 ${day ? "bg-white/15" : "bg-[#E8B84C] text-black"}`}>today</a>
      <button
        type="button"
        className="rounded-full bg-[#B83232] px-2 py-1"
        onClick={async () => {
          await onReset();
          sessionStorage.removeItem(PLAYING);
          location.assign("/hunt?day=1"); // eslint-disable-line @next/next/no-location-assign-relative-destination -- a full load starts the hunt fresh
        }}
      >
        reset
      </button>
    </nav>
  );
}
