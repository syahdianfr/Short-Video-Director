// Ashabul Kahfi part 1: the 3D plate (one or two StageLayers while crossfading) with a short fade at the end.
// Overlays (the Arabic du'a of 18:10, the name card "مُحَمَّد ﷺ"), the edit finish and the sound are added in the
// HyperFrames project hf/kahfi01, which takes this plate as its footage.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { StageLayer } from "../ep01/Stage";
import { makeK1 } from "./world_k1";
import { layersAt, TOTAL } from "./shots_k1";

export const K1_FRAMES = TOTAL;

export const Kahfi01: React.FC = () => {
  const f = useCurrentFrame();
  const layers = layersAt(f);
  const fade = Math.max(0, Math.min(1, (f - (TOTAL - 16)) / 15));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {layers.map((l, i) => <StageLayer key={i ? "over" : "base"} make={makeK1} alpha={l.alpha} shot={l.id} />)}
      {fade > 0 && <AbsoluteFill style={{ background: "#000", opacity: fade }} />}
    </AbsoluteFill>
  );
};
