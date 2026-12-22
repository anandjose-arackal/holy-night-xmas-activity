"use client";

// The bar at the bottom of the relay: "Read aloud" turns the microphone on, the ring fills while the child reads, and
// "I have read" opens, with a chime, once half of the voice was heard and the last verse is on screen. Sound is checked on the phone only (lib/voice/useVoicePrayer.ts).
import { useEffect, useState, type RefObject } from "react";
import { CheckIcon, MicIcon } from "@/components/day";
import type { useT } from "@/lib/i18n";
import { play } from "@/lib/sound";
import { parch, pill, redBtn } from "@/lib/ui";
import { useVoicePrayer, type VoiceError } from "@/lib/voice/useVoicePrayer";

type T = ReturnType<typeof useT>["t"];
const MIC_ERR = {
  denied: "micDenied",
  nomic: "micNone",
  busy: "micBusy",
  insecure: "micInsecure",
  old: "micOld",
  download: "micDownload",
  unknown: "micUnknown",
} as const satisfies Record<VoiceError, keyof T>;

export function ReadAloud({ requiredMs, end, busy, onFinish, t }: { requiredMs: number; end: RefObject<HTMLElement | null>; busy: boolean; onFinish: () => void; t: T }) {
  const [heard, setHeard] = useState(false); // all of the voice
  const [atEnd, setAtEnd] = useState(false);
  const [ready, setReady] = useState(false); // stays true: the child may scroll back up
  useEffect(() => {
    // -110px: the end of the verses must be above this bar, not behind it
    const o = new IntersectionObserver(([e]) => setAtEnd(e.isIntersecting), { rootMargin: "0px 0px -110px 0px" });
    o.observe(end.current!);
    return () => o.disconnect();
  }, [end]);
  const v = useVoicePrayer({
    requiredMs,
    noLimit: true,
    onVerified: () => setHeard(true),
  });
  const { stop } = v;
  const enough = heard || v.confirmedMs >= requiredMs / 2;
  useEffect(() => {
    if (ready || !atEnd || !enough) return;
    setReady(true); // eslint-disable-line react-hooks/set-state-in-effect -- reaching the last verse is what completes the reading
    stop();
    play("shine");
    navigator.vibrate?.(200);
  }, [ready, atEnd, enough, stop]);
  const pct = heard ? 100 : Math.min(100, Math.round((v.optimisticMs / requiredMs) * 100));
  const active = v.status === "loading" || v.status === "listening" || v.status === "paused";
  const label =
    v.status === "loading" ? t.prayPreparing
    : v.status === "paused" ? (v.autoPaused ? t.prayAutoPaused : t.prayPaused)
    : v.speaking ? t.prayHeard
    : v.nudge ? t.relayKeep
    : t.prayListening;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <section className={`${parch} mx-auto flex w-full max-w-md flex-col gap-2.5 p-3 text-center ${ready ? "shadow-[0_0_32px_8px_rgba(255,214,90,0.9)] motion-safe:animate-[hunt-pop_.6s_ease-out]" : ""}`}>
        {ready ? (
          <>
            <p role="alert" className="flex items-center justify-center gap-2 font-display leading-snug font-bold text-[#2f7a3b]">
              <CheckIcon width={22} height={22} strokeWidth={3.5} className="shrink-0" /> {t.relayHeard}
            </p>
            <button type="button" className={`${redBtn} w-full`} disabled={busy} onClick={onFinish}>
              ✓ {t.relayFinish}
            </button>
          </>
        ) : heard ? (
          <p role="status" className="font-display leading-snug font-bold text-crimson-dark">
            {t.relayScroll} <span aria-hidden>👇</span>
          </p>
        ) : active ? (
          <div className="flex items-center gap-3">
            <div className="relative flex size-18 shrink-0 items-center justify-center">
              {v.speaking && <span aria-hidden className="absolute inset-1 rounded-full bg-[#f5c542]/60 motion-safe:animate-ping" />}
              <span aria-hidden className="absolute inset-0 rounded-full" style={{ background: `conic-gradient(#e0a21a ${pct * 3.6}deg, #d9cbb0 0deg)` }} />
              <span
                aria-hidden
                className={`relative flex size-14 items-center justify-center rounded-full text-white ${
                  v.status === "listening" ? "bg-gradient-to-b from-[#d8333a] to-crimson-dark" : "bg-gradient-to-b from-[#a08a6a] to-[#6b5a40]"
                } ${v.status === "loading" ? "motion-safe:animate-pulse" : ""}`}
              >
                <MicIcon width={28} height={28} strokeWidth={2.2} />
              </span>
            </div>
            <div className="min-w-0 flex-1 text-left">
              <p aria-live="polite" className="font-display leading-snug font-bold text-crimson-dark">
                {label}
              </p>
              <p role="progressbar" aria-label={t.relayRead} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} className="text-sm font-bold tabular-nums text-ink-soft">
                {pct}%
              </p>
            </div>
            {v.status === "listening" && (
              <button type="button" className={`${pill} shrink-0`} onClick={v.pause}>
                {t.prayPause}
              </button>
            )}
            {v.status === "paused" && (
              <button type="button" className={`${redBtn} min-h-11! shrink-0 px-4! text-base!`} onClick={v.resume}>
                {t.prayResume}
              </button>
            )}
          </div>
        ) : (
          <>
            {v.status === "error" && v.error ? (
              <div role="alert">
                <p className="font-display font-bold text-crimson-dark">{t[MIC_ERR[v.error]]}</p>
                {v.error === "denied" && <p className="text-sm text-ink-soft" lang="en">{t.micDeniedParent}</p>}
              </div>
            ) : (
              <p className="text-sm leading-snug font-semibold">{t.relayReadHint}</p>
            )}
            <button type="button" className={`${redBtn} w-full`} onClick={v.start}>
              <MicIcon width={26} height={26} strokeWidth={2.4} /> {v.status === "error" ? t.prayRetry : t.relayRead}
            </button>
            <p className="text-xs leading-snug text-ink-soft">🔒 {t.prayPrivacyChild}</p>
          </>
        )}
      </section>
    </div>
  );
}
