import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import { Composition } from "remotion";
import { Launch } from "./videos/launch/Launch";
import { DURATION } from "./videos/launch/cues";

type Props = { fps: number; debug: boolean };

export const RemotionRoot = () => (
  <Composition
    id="Launch"
    component={Launch}
    width={1920}
    height={1080}
    fps={60}
    durationInFrames={Math.round(DURATION * 60)}
    defaultProps={{ fps: 60, debug: false } satisfies Props}
    calculateMetadata={({ props }) => {
      const fps = (props as Props).fps ?? 60;
      return { fps, durationInFrames: Math.round(DURATION * fps) };
    }}
  />
);
