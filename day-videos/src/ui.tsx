import { Audio } from "@remotion/media";
import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { Part } from "./fit";
import { C, FONT, voiceOf, type Lang } from "./theme";

/** The app's painted village, softened so text on top stays readable. */
export const Backdrop = ({ night = false, dim = 0.35 }: { night?: boolean; dim?: number }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const zoom = interpolate(frame, [0, durationInFrames], [1.05, 1.12]);
  return (
    <AbsoluteFill style={{ background: C.night }}>
      <Img
        src={staticFile(`bg/village-tall${night ? "-night" : ""}.webp`)}
        style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${zoom})`, filter: "blur(6px)" }}
      />
      <AbsoluteFill style={{ background: `rgba(36,21,26,${dim})` }} />
    </AbsoluteFill>
  );
};

/** Pop-in used for labels and cards. */
export const usePop = (delay = 0) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping: 14 } });
};

export const Pill = ({ children, delay = 0, color = C.crimson }: { children: ReactNode; delay?: number; color?: string }) => {
  const p = usePop(delay);
  return (
    <div
      style={{
        alignSelf: "center",
        padding: "18px 44px",
        borderRadius: 999,
        background: `linear-gradient(${color}, ${C.crimsonDark})`,
        border: `4px solid ${C.rim}`,
        color: C.cream,
        fontFamily: FONT.display,
        fontWeight: 900,
        fontSize: 50,
        letterSpacing: 1,
        boxShadow: "0 10px 30px rgba(0,0,0,0.35)",
        transform: `scale(${p}) translateY(${(1 - p) * -40}px)`,
        opacity: p,
      }}
    >
      {children}
    </div>
  );
};

/** Parchment card with the app's gold rim. */
export const Card = ({ children, delay = 6, style }: { children: ReactNode; delay?: number; style?: CSSProperties }) => {
  const p = usePop(delay);
  return (
    <div
      style={{
        background: `linear-gradient(${C.parchment}, ${C.parchment2})`,
        border: `6px solid ${C.rim}`,
        borderRadius: 48,
        padding: "64px 64px",
        color: C.ink,
        boxShadow: "0 30px 80px rgba(0,0,0,0.45), inset 0 0 40px rgba(220,174,85,0.25)",
        transform: `translateY(${(1 - p) * 120}px)`,
        opacity: p,
        display: "flex",
        flexDirection: "column",
        gap: 32,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** The league's emblem, name and "Kerala State", as on the app's sign-in page (components/Splash.tsx OrgName). */
export const OrgBadge = ({ subtitle }: { subtitle: string }) => (
  <AbsoluteFill style={{ alignItems: "center", paddingTop: 48, pointerEvents: "none" }}>
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 20,
        padding: "10px 40px 10px 10px",
        borderRadius: 999,
        background: `linear-gradient(${C.parchment}, ${C.parchment2})`,
        border: `4px solid ${C.rim}`,
        boxShadow: "0 8px 24px rgba(0,0,0,0.35)",
      }}
    >
      <Img src={staticFile("brand/cml-logo.webp")} style={{ width: 96, height: 96 }} />
      <div style={{ fontFamily: FONT.display, lineHeight: 1.2 }}>
        <div style={{ fontWeight: 900, fontSize: 34, color: C.crimsonDark }}>Cherupushpa Mission League</div>
        <div style={{ fontWeight: 700, fontSize: 28, color: C.inkSoft }}>{subtitle}</div>
      </div>
    </div>
  </AbsoluteFill>
);

/** Vertical layout with the safe area the video-layout rules ask for. */
export const Stage = ({ children }: { children: ReactNode }) => (
  <AbsoluteFill style={{ padding: "150px 80px 150px", display: "flex", flexDirection: "column", justifyContent: "center", gap: 48 }}>
    {children}
  </AbsoluteFill>
);

export const Heading = ({ children, lang, size = 84, color = C.crimsonDark }: { children: ReactNode; lang: Lang; size?: number; color?: string }) => (
  <div style={{ fontFamily: FONT.display, fontWeight: 900, fontSize: lang === "ml" ? size * 0.85 : size, lineHeight: 1.2, color, textAlign: "center" }}>
    {children}
  </div>
);

export const bodyStyle = (lang: Lang, size = 52): CSSProperties => ({
  fontFamily: FONT.body,
  fontSize: lang === "ml" ? size * 0.88 : size,
  lineHeight: lang === "ml" ? 1.6 : 1.45,
  color: C.ink,
});

/** Shows pages of text one after another, each fading in and out. */
export const Pages = ({ pages, frames, lang, size, align = "left", start = 0 }: { pages: string[]; frames: number[]; lang: Lang; size?: number; align?: "left" | "center"; start?: number }) => {
  const frame = useCurrentFrame() - start; // before start the first page is laid out but hidden
  let end = 0;
  const i = frames.findIndex((f) => (end += f) > frame);
  const at = i < 0 ? pages.length - 1 : i;
  const from = frames.slice(0, at).reduce((a, b) => a + b, 0);
  const local = frame - from;
  const len = frames[at];
  const o = interpolate(local, [0, 10, len - 8, len], [0, 1, 1, at === pages.length - 1 ? 1 : 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "relative" }}>
      <div style={{ ...bodyStyle(lang, size), textAlign: align, opacity: o, transform: `translateY(${(1 - o) * 20}px)` }}>{pages[at]}</div>
      {pages.length > 1 && (
        <div style={{ display: "flex", gap: 14, justifyContent: "center", marginTop: 36 }}>
          {pages.map((_, j) => (
            <div key={j} style={{ width: 18, height: 18, borderRadius: 9, background: j === at ? C.crimson : C.rim, opacity: j === at ? 1 : 0.5 }} />
          ))}
        </div>
      )}
    </div>
  );
};

/** The ElevenLabs narration for a part of the day, starting `from` frames in. Silent when not recorded. */
export const Voice = ({ day, lang, part, from = 0 }: { day: number; lang: Lang; part: Part; from?: number }) => {
  const v = voiceOf(day, lang, part);
  return v ? (
    <Sequence from={from} layout="none">
      <Audio src={staticFile(`voice/${v.file}`)} />
    </Sequence>
  ) : null;
};
