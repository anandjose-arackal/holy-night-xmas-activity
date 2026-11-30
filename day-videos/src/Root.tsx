import { Composition, Folder } from "remotion";
import { DayVideo, dayFrames, type DayProps } from "./DayVideo";
import { Unlock, unlockFrames } from "./scenes/Unlock";
import { Village, villageFrames } from "./scenes/Village";
import { FPS } from "./theme";

// Phone-first vertical video. Pick the day and language in the Studio's props panel, or pass --props when rendering.
const size = { width: 1080, height: 1920, fps: FPS };
const defaults: DayProps = { day: 1, lang: "ml" };

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="Day"
      component={DayVideo}
      {...size}
      durationInFrames={dayFrames(defaults)}
      defaultProps={defaults}
      calculateMetadata={({ props }) => ({ durationInFrames: dayFrames(props) })}
    />
    <Folder name="Scenes">
      <Composition id="TreasureUnlock" component={Unlock} {...size} durationInFrames={unlockFrames(defaults)} defaultProps={defaults} />
      <Composition id="Village" component={Village} {...size} durationInFrames={villageFrames({ day: 2, lang: "ml" })} defaultProps={{ day: 2, lang: "ml" as const }} />
    </Folder>
  </>
);
