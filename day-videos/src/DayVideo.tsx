import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { slide } from "@remotion/transitions/slide";
import { Fragment } from "react";
import { AbsoluteFill } from "remotion";
import { OrgBadge } from "./ui";
import type { Lang } from "./theme";
import { Outro, OUTRO_FRAMES } from "./scenes/Outro";
import { Village, villageFrames } from "./scenes/Village";
import { Unlock, unlockFrames } from "./scenes/Unlock";
import { Prayer, prayerFrames, Question, questionFrames, Reading, readingFrames, Story, storyFrames, Task, taskFrames } from "./scenes/Steps";

// The app is one deployment with several sites (lib/site.ts); the badge names the one the video is for.
export const SITES = { state: "Kerala State", thamarassery: "Thamarassery Diocese" } as const;
export type DayProps = { day: number; lang: Lang; site?: keyof typeof SITES };

const T = 15; // each transition overlaps the scenes on both sides by this many frames

// Order of a day: the treasure opens first, then the five steps, then the treasure goes into the village, then what to do in the app.
const scenes = (p: DayProps) => [
  { name: "Treasure unlock", frames: unlockFrames(p), el: <Unlock {...p} /> },
  { name: "Reading", frames: readingFrames(p), el: <Reading {...p} /> },
  { name: "Question", frames: questionFrames(p), el: <Question {...p} /> },
  { name: "Task", frames: taskFrames(p), el: <Task {...p} /> },
  { name: "Prayer", frames: prayerFrames(p), el: <Prayer {...p} /> },
  { name: "Story", frames: storyFrames(p), el: <Story {...p} /> },
  { name: "Village", frames: villageFrames(p), el: <Village {...p} /> },
  { name: "Outro", frames: OUTRO_FRAMES, el: <Outro {...p} /> },
];

export const dayFrames = (p: DayProps) => {
  const s = scenes(p);
  return s.reduce((a, x) => a + x.frames, 0) - T * (s.length - 1);
};

export const DayVideo = (p: DayProps) => (
  <AbsoluteFill>
    <TransitionSeries>
      {scenes(p).map((s, i) => (
        <Fragment key={s.name}>
          {i > 0 && (
            <TransitionSeries.Transition
              presentation={slide({ direction: "from-right" })}
              timing={linearTiming({ durationInFrames: T })}
            />
          )}
          <TransitionSeries.Sequence name={s.name} durationInFrames={s.frames}>
            {s.el}
          </TransitionSeries.Sequence>
        </Fragment>
      ))}
    </TransitionSeries>
    <OrgBadge subtitle={SITES[p.site ?? "state"]} />
  </AbsoluteFill>
);
