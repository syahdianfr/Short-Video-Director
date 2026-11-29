// Light presets for the Ashabul Kahfi series (two-tone world + cards), and a blend between two presets.
import * as THREE from "three";
import { LIGHTS, LightPreset } from "../ep01/lights";
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

// ---------------- light presets ----------------
export const DAY_K: LightPreset = {
  ...LIGHTS.day, lit: [1.62, 1.46, 1.2], shade: [0.52, 0.43, 0.4], lift: [0.06, 0.05, 0.05], charTint: [1.0, 0.95, 0.88],
  fog: "#dcd2c2", fogNear: 120, fogFar: 2600, sunCol: "#fff1d8", sunI: 3.0, actorShadow: true,
};
export const DUSK_K: LightPreset = { ...LIGHTS.golden, fogNear: 140, fogFar: 2400, actorShadow: true, charTint: [1.0, 0.82, 0.66],
  lit: [1.75, 1.12, 0.72], shade: [0.66, 0.56, 0.56], lift: [0.08, 0.065, 0.065] };
export const DAWN_K: LightPreset = { ...DUSK_K, lit: [1.35, 1.0, 0.8], shade: [0.4, 0.33, 0.36], lift: [0.07, 0.05, 0.07], charTint: [1.0, 0.88, 0.8],
  sunCol: "#ffcfa0", sunI: 4.2 };
export const NIGHT_K: LightPreset = {
  // moonlight: pale blue on the lit faces, deep blue-grey shade (with low albedo saturation set per shot: `sat`)
  ...LIGHTS.day, lit: [2.3, 2.75, 3.8], shade: [0.62, 0.72, 1.05], lift: [0.05, 0.06, 0.11], lambert: 0.3,   // bright: the Neutral tone map's toe turns dark warm albedo into purple
  charTint: [0.62, 0.7, 0.95], charShade: 0.8, fog: "#2a3352", fogNear: 300, fogFar: 3200, sunCol: "#a8b8ff", sunI: 1.1, actorShadow: false,
};
/** the town at night (part 1 lesson): the paving is pale, so the moon stays low and the lamps carry the warmth */
export const TOWN_NIGHT_K: LightPreset = { ...NIGHT_K, lit: [0.78, 0.9, 1.3], shade: [0.2, 0.24, 0.38], lift: [0.03, 0.035, 0.07], charTint: [0.8, 0.82, 0.98] };
export const MIST_K: LightPreset = { ...DAY_K, lit: [1.3, 1.24, 1.16], shade: [0.5, 0.48, 0.52], lift: [0.06, 0.06, 0.07], fog: "#c9ccd0", fogNear: 3, fogFar: 70, actorShadow: false };
const C3K = ["lit", "shade", "lift", "charTint", "sideTint", "blob"] as const;
const NK = ["lambert", "sideK", "term", "charShade", "charGrad", "bodyGrad", "fogNear", "fogFar", "sunI", "hemiI", "bias", "normalBias"] as const;
const SK = ["fog", "sunCol", "sky", "ground"] as const;
/** blend two presets (numbers and colours) */
export const mixPreset = (a: LightPreset, b: LightPreset, u: number): LightPreset => {
  if (u <= 0) return a; if (u >= 1) return b;
  const o = { ...a } as LightPreset;
  for (const k of C3K) (o[k] as number[]) = (a[k] as number[]).map((v, i) => lerp(v, (b[k] as number[])[i], u));
  for (const k of NK) (o[k] as number) = lerp(a[k] as number, b[k] as number, u);
  for (const k of SK) (o[k] as string) = "#" + new THREE.Color(a[k]).lerp(new THREE.Color(b[k]), u).getHexString();
  o.actorShadow = u < 0.5 ? a.actorShadow : b.actorShadow;
  return o;
};

