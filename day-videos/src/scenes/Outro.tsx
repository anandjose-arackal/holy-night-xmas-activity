import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, FONT, LABELS, type Lang } from "../theme";
import { Backdrop, bodyStyle, Card, usePop } from "../ui";

/** Closing card, shown without voice: what to do in the app today. */
export const OUTRO_FRAMES = 135;
export const Outro = ({ lang }: { day: number; lang: Lang }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const out = interpolate(frame, [durationInFrames - 15, durationInFrames], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <Backdrop night dim={0.5} />
      <AbsoluteFill style={{ padding: "260px 80px 150px", display: "flex", flexDirection: "column", justifyContent: "center", gap: 48 }}>
        <Img src={staticFile("brand/cml-logo.webp")} style={{ width: 220, height: 220, alignSelf: "center" }} />
        <Card delay={4}>
          {LABELS[lang].steps.map((s, i) => (
            <Step key={s} n={i + 1} delay={10 + i * 8} lang={lang}>
              {s}
            </Step>
          ))}
        </Card>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Step = ({ n, delay, lang, children }: { n: number; delay: number; lang: Lang; children: string }) => {
  const p = usePop(delay);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 32, opacity: p, transform: `translateX(${(1 - p) * 60}px)` }}>
      <div style={{ flex: "none", width: 96, height: 96, borderRadius: 48, background: C.crimson, border: `5px solid ${C.rim}`, color: C.cream, fontFamily: FONT.display, fontWeight: 900, fontSize: 52, display: "flex", alignItems: "center", justifyContent: "center" }}>
        {n}
      </div>
      <div style={{ ...bodyStyle(lang, 58), fontWeight: 700 }}>{children}</div>
    </div>
  );
};
