import { Audio } from "@remotion/media";
import { AbsoluteFill, staticFile, useCurrentFrame } from "remotion";
import { STORY_SECS } from "../fit";
import { C, FONT, getDay, LABELS, pages, speechFrames, fitText, type Lang } from "../theme";
import { Backdrop, bodyStyle, Card, Heading, Pages, Pill, Stage, usePop, Voice } from "../ui";

type P = { day: number; lang: Lang };
// No waiting between screens: each scene lasts as long as its narration, plus a short settle at each end.
const IN = 12; // the label pops, then the voice starts
const OUT = 12;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

const Chime = () => <Audio src={staticFile("sounds/bell.mp3")} volume={0.35} />;

/* Reading: the Bible part said aloud, then the day's reflection. */
export const readingFrames = ({ day, lang }: P) => IN + speechFrames(day, lang, "read") + OUT;
export const Reading = ({ day, lang }: P) => {
  const t = getDay(day)[lang];
  const { gospel } = getDay(day);
  return (
    <AbsoluteFill>
      <Backdrop />
      <Chime />
      <Voice day={day} lang={lang} part="read" from={IN} />
      <Stage>
        <Pill>{LABELS[lang].read}</Pill>
        <Card>
          <Heading lang={lang}>{t.title}</Heading>
          <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 46, color: C.crimson, textAlign: "center" }}>{t.ref}</div>
          <div style={{ height: 4, background: C.rim, borderRadius: 2, opacity: 0.6 }} />
          <div style={{ ...bodyStyle(lang, 56), textAlign: "center" }}>{t.reflection}</div>
          {gospel && (
            <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 40, color: C.inkSoft, textAlign: "center" }}>
              {LABELS[lang].gospel}: {lang === "ml" ? gospel.ml : gospel.ref}
            </div>
          )}
        </Card>
      </Stage>
    </AbsoluteFill>
  );
};

/* Question: the app's fill-the-missing-word quiz. The answer is not shown: children find it in the app. */
const LOOK = 75; // a moment to read the choices after the voice asks
export const questionFrames = ({ day, lang }: P) => IN + speechFrames(day, lang, "quiz") + LOOK;
export const Question = ({ day, lang }: P) => {
  const q = getDay(day)[lang].quiz;
  const L = LABELS[lang];
  return (
    <AbsoluteFill>
      <Backdrop />
      <Chime />
      <Voice day={day} lang={lang} part="quiz" from={IN} />
      <Stage>
        <Pill>{L.question}</Pill>
        <Card>
          <Heading lang={lang} size={64}>
            {L.quiz}
          </Heading>
          <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 40, color: C.crimson, textAlign: "center" }}>{q.ref}</div>
          <div style={{ ...bodyStyle(lang, 54), textAlign: "center" }}>
            {q.before}
            <span style={{ display: "inline-block", minWidth: 220, margin: "0 6px", borderBottom: `6px solid ${C.crimson}` }}> </span>
            {q.after}
          </div>
        </Card>
        <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 22 }}>
          {q.options.map((o, i) => (
            <Option key={o} delay={IN + i * 6} lang={lang}>
              {o}
            </Option>
          ))}
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

const Option = ({ children, delay, lang }: { children: string; delay: number; lang: Lang }) => {
  const p = usePop(delay);
  return (
    <div
      style={{
        ...bodyStyle(lang, 50),
        fontWeight: 700,
        textAlign: "center",
        padding: "30px 20px",
        borderRadius: 32,
        background: C.parchment,
        border: `5px solid ${C.rim}`,
        boxShadow: "0 12px 30px rgba(0,0,0,0.3)",
        transform: `scale(${p})`,
        opacity: p,
      }}
    >
      {children}
    </div>
  );
};

/* Task: what to do today. */
export const taskFrames = ({ day, lang }: P) => IN + speechFrames(day, lang, "task") + OUT;
export const Task = ({ day, lang }: P) => {
  const t = getDay(day)[lang];
  const p = usePop(IN);
  return (
    <AbsoluteFill>
      <Backdrop />
      <Chime />
      <Voice day={day} lang={lang} part="task" from={IN} />
      <Stage>
        <Pill>{LABELS[lang].task}</Pill>
        <Card>
          <div style={{ alignSelf: "center", width: 150, height: 150, borderRadius: 75, background: C.forest, border: `6px solid ${C.rim}`, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${p})` }}>
            <svg viewBox="0 0 24 24" width="90" height="90" fill="none" stroke={C.cream} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12.5l4.5 4.5L19 7.5" strokeDasharray="24" strokeDashoffset={24 * (1 - p)} />
            </svg>
          </div>
          <div style={{ ...bodyStyle(lang, 60), textAlign: "center", fontWeight: 600 }}>{t.task}</div>
        </Card>
      </Stage>
    </AbsoluteFill>
  );
};

/* Prayer: which prayer to say today, how many times and about how long, by candlelight. */
export const prayerFrames = ({ day, lang }: P) => IN + speechFrames(day, lang, "pray") + OUT;
export const Prayer = ({ day, lang }: P) => {
  const frame = useCurrentFrame();
  const { line, count } = getDay(day)[lang].pray;
  const L = LABELS[lang];
  const glow = 0.6 + Math.sin(frame / 9) * 0.1 + Math.sin(frame / 4.3) * 0.05;
  const p = usePop(IN + 20);
  return (
    <AbsoluteFill>
      <Backdrop night dim={0.55} />
      <Audio src={staticFile("sounds/prayer.mp3")} volume={0.3} />
      <Voice day={day} lang={lang} part="pray" from={IN} />
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 70%, rgba(255,200,110,${glow * 0.45}), transparent 55%)` }} />
      <Stage>
        <Pill>{L.prayer}</Pill>
        <div style={{ ...bodyStyle(lang, 72), color: C.cream, textAlign: "center", fontFamily: FONT.display, fontWeight: 700, textShadow: "0 4px 20px rgba(0,0,0,0.6)" }}>{line}</div>
        <div style={{ display: "flex", justifyContent: "center", gap: 28, transform: `scale(${p})`, opacity: p }}>
          <Badge>
            × {count} {L.times}
          </Badge>
        </div>
        <Candle glow={glow} />
      </Stage>
    </AbsoluteFill>
  );
};

const Badge = ({ children }: { children: React.ReactNode }) => (
  <div style={{ padding: "16px 40px", borderRadius: 999, background: C.gold, color: C.crimsonDark, border: `4px solid ${C.rim}`, fontFamily: FONT.display, fontWeight: 900, fontSize: 52 }}>{children}</div>
);

const Candle = ({ glow }: { glow: number }) => (
  <svg viewBox="0 0 100 160" width="160" height="256" style={{ alignSelf: "center" }}>
    <ellipse cx="50" cy="38" rx={14 * glow + 4} ry={26 * glow + 4} fill="rgba(255,190,90,0.35)" />
    <path d="M50 14 C58 30 60 40 50 52 C40 40 42 30 50 14Z" fill="#ffd27a" transform={`scale(1 ${0.9 + glow * 0.15})`} style={{ transformOrigin: "50px 52px" }} />
    <path d="M50 30 C54 38 54 44 50 50 C46 44 46 38 50 30Z" fill="#fff6d8" />
    <rect x="34" y="54" width="32" height="96" rx="6" fill={C.cream} />
    <rect x="34" y="54" width="10" height="96" rx="5" fill="#fff" opacity="0.6" />
  </svg>
);

/* Story: its title, then the story (cut to about STORY_SECS) in pages that turn with the voice. */
export const storyFrames = ({ day, lang }: P) => IN + speechFrames(day, lang, "story") + OUT;
export const Story = ({ day, lang }: P) => {
  const t = getDay(day)[lang];
  const ps = pages(fitText(t.story.body, STORY_SECS), lang === "ml" ? 240 : 300);
  // the title is said first, so pages share the time after it in proportion to their length
  const speak = speechFrames(day, lang, "story");
  const titleShare = Math.round((speak * t.story.title.length) / (t.story.title.length + sum(ps.map((x) => x.length))));
  const room = speak - titleShare + OUT;
  const frames = ps.map((x) => Math.floor((room * x.length) / sum(ps.map((y) => y.length))));
  frames[frames.length - 1] += room - sum(frames);
  return (
    <AbsoluteFill>
      <Backdrop />
      <Chime />
      <Voice day={day} lang={lang} part="story" from={IN} />
      <Stage>
        <Pill>{LABELS[lang].story}</Pill>
        <Card>
          <Heading lang={lang} size={76}>
            {t.story.title}
          </Heading>
          <div style={{ height: 4, background: C.rim, borderRadius: 2, opacity: 0.6 }} />
          <Pages pages={ps} frames={frames} lang={lang} size={48} start={IN + titleShare} />
        </Card>
      </Stage>
    </AbsoluteFill>
  );
};
