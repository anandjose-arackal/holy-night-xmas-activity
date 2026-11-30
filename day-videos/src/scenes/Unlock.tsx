import { Audio } from "@remotion/media";
import { AbsoluteFill, Img, interpolate, random, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, FONT, getDay, LABELS, speechFrames, type Lang } from "../theme";
import { Backdrop, Heading, Pill, Voice } from "../ui";

const VOICE_AT = 15; // the theme is said while the lock shakes; the treasure's name lands after it opens
export const unlockFrames = ({ day, lang }: { day: number; lang: Lang }) => Math.max(BURST + 70, VOICE_AT + speechFrames(day, lang, "intro") + 15);
const SHAKE = [15, 40]; // lock wobbles
const OPEN = 44; // shackle pops
const BURST = 54; // light bursts and the treasure shows

const Padlock = ({ open }: { open: number }) => (
  <svg viewBox="0 0 100 120" width="100%" height="100%">
    <defs>
      <linearGradient id="g" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#f7d774" />
        <stop offset="1" stopColor="#c98a12" />
      </linearGradient>
    </defs>
    {/* shackle: lifts and swings open */}
    <g transform={`translate(0 ${-open * 16}) rotate(${open * -25} 74 52)`}>
      <path d="M26 54 V34 a24 24 0 0 1 48 0 V54" fill="none" stroke="#b9871c" strokeWidth="11" strokeLinecap="round" />
    </g>
    <rect x="12" y="50" width="76" height="62" rx="14" fill="url(#g)" stroke="#8a5a08" strokeWidth="3" />
    <circle cx="50" cy="76" r="8" fill="#5a3a05" />
    <rect x="46" y="78" width="8" height="18" rx="3" fill="#5a3a05" />
  </svg>
);

const Rays = ({ frame }: { frame: number }) => {
  const { durationInFrames } = useVideoConfig();
  const o = interpolate(frame, [BURST - 4, BURST + 10, durationInFrames], [0, 1, 0.6], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <svg viewBox="-500 -500 1000 1000" style={{ position: "absolute", width: 1600, height: 1600, opacity: o, transform: `rotate(${frame * 0.4}deg)` }}>
      {Array.from({ length: 16 }, (_, i) => (
        <path key={i} d="M0 0 L-38 -520 L38 -520 Z" fill="rgba(255,230,160,0.22)" transform={`rotate(${i * 22.5})`} />
      ))}
      <circle r="260" fill="url(#halo)" />
      <defs>
        <radialGradient id="halo">
          <stop offset="0" stopColor="rgba(255,240,200,0.9)" />
          <stop offset="1" stopColor="rgba(255,240,200,0)" />
        </radialGradient>
      </defs>
    </svg>
  );
};

const Sparkles = ({ frame }: { frame: number }) => {
  const t = frame - BURST;
  if (t < 0) return null;
  return (
    <>
      {Array.from({ length: 40 }, (_, i) => {
        const a = random(`a${i}`) * Math.PI * 2;
        const speed = 8 + random(`s${i}`) * 14;
        const d = speed * t * (1 - Math.min(t, 60) / 140);
        const size = 10 + random(`z${i}`) * 18;
        const o = interpolate(t, [0, 8, 50, 80], [0, 1, 0.8, 0], { extrapolateRight: "clamp" });
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              width: size,
              height: size,
              transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d + t * 1.5}px) rotate(45deg)`,
              background: i % 3 ? C.gold : "#fff",
              borderRadius: 3,
              opacity: o,
              boxShadow: `0 0 ${size}px ${C.gold}`,
            }}
          />
        );
      })}
    </>
  );
};

export const Unlock = ({ day, lang }: { day: number; lang: Lang }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const d = getDay(day);
  const t = d[lang];
  const L = LABELS[lang];

  const shake = frame > SHAKE[0] && frame < OPEN ? Math.sin(frame * 1.6) * interpolate(frame, SHAKE, [4, 16], { extrapolateRight: "clamp" }) : 0;
  const open = spring({ frame: frame - OPEN, fps, config: { damping: 9 } });
  const lockGone = interpolate(frame, [OPEN + 6, BURST + 4], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const reveal = interpolate(frame, [BURST, BURST + 24], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const pop = spring({ frame: frame - BURST, fps, config: { damping: 8, mass: 0.8 } });
  const flash = interpolate(frame, [BURST - 2, BURST + 2, BURST + 16], [0, 0.85, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const float = frame > BURST ? Math.sin((frame - BURST) / 14) * 12 : 0;

  return (
    <AbsoluteFill>
      <Backdrop night dim={0.45} />
      <Audio src={staticFile("sounds/village-night.mp3")} volume={0.25} />
      <Voice day={day} lang={lang} part="intro" from={VOICE_AT} />
      <Sequence from={OPEN} layout="none">
        <Audio src={staticFile("sounds/shimmer.mp3")} volume={0.8} />
      </Sequence>
      <Sequence from={BURST} layout="none">
        <Audio src={staticFile("sounds/shine.mp3")} volume={0.9} />
      </Sequence>

      <AbsoluteFill style={{ alignItems: "center", paddingTop: 230 }}>
        <Heading lang={lang} size={110} color={C.gold}>
          {L.day} {d.label}
        </Heading>
        <div style={{ fontFamily: FONT.body, fontWeight: 600, fontSize: 36, color: C.gold, marginTop: 10, opacity: 0.85 }}>{L.theme}</div>
        <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: lang === "ml" ? 56 : 60, color: C.cream }}>
          {t.title}
        </div>
      </AbsoluteFill>

      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <Rays frame={frame} />
        <Sparkles frame={frame} />
        {/* the treasure: a dark silhouette until the lock opens */}
        <div style={{ position: "relative", width: 620, height: 620, transform: `rotate(${shake * 0.3}deg) translateY(${float}px) scale(${0.85 + pop * 0.15})` }}>
          <Img
            src={staticFile(`treasures/${d.image}.webp`)}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "contain",
              filter: `brightness(${reveal}) drop-shadow(0 0 ${reveal * 50}px rgba(255,220,140,${reveal * 0.8}))`,
              opacity: 0.35 + reveal * 0.65,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              width: 260,
              height: 312,
              marginLeft: -130,
              marginTop: -156,
              transform: `rotate(${shake}deg) translateY(${(1 - lockGone) * 240}px) scale(${1 + (1 - lockGone) * 0.2})`,
              opacity: lockGone,
              filter: "drop-shadow(0 12px 20px rgba(0,0,0,0.5))",
            }}
          >
            <Padlock open={open} />
          </div>
        </div>
      </AbsoluteFill>

      <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 230, gap: 30 }}>
        {frame >= BURST + 8 && (
          <>
            <Pill delay={BURST + 8}>{L.unlocked}</Pill>
            <Heading lang={lang} size={88} color={C.cream}>
              <span style={{ opacity: interpolate(frame, [BURST + 18, BURST + 30], [0, 1], { extrapolateRight: "clamp" }) }}>{t.treasure.name}</span>
            </Heading>
            <div
              style={{
                fontFamily: FONT.body,
                fontSize: lang === "ml" ? 40 : 44,
                color: C.gold,
                textAlign: "center",
                maxWidth: 900,
                opacity: interpolate(frame, [BURST + 30, BURST + 45], [0, 1], { extrapolateRight: "clamp" }),
              }}
            >
              {t.treasure.desc}
            </div>
          </>
        )}
      </AbsoluteFill>

      <AbsoluteFill style={{ background: "#fff8e0", opacity: flash }} />
    </AbsoluteFill>
  );
};
