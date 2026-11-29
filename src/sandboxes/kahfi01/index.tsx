// Ashabul Kahfi part 1 plate: 1080x1920 (QA stills) and 1440x2560 (final 2K).
import React from "react";
import { Composition, registerRoot } from "remotion";
import { Kahfi01, K1_FRAMES } from "../../videos/kahfi01/Kahfi01";

const Root: React.FC = () => (
  <>
    <Composition id="K1" component={Kahfi01} durationInFrames={K1_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="K1-2K" component={Kahfi01} durationInFrames={K1_FRAMES} fps={30} width={1440} height={2560} />
  </>
);
registerRoot(Root);
