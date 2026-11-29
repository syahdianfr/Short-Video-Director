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
  lit: [1.45, 0.86, 0.52], shade: [0.36, 0.27, 0.3], lift: [0.06, 0.04, 0.06] };
export const DAWN_K: LightPreset = { ...DUSK_K, lit: [1.35, 1.0, 0.8], shade: [0.4, 0.33, 0.36], lift: [0.07, 0.05, 0.07], charTint: [1.0, 0.88, 0.8],
  sunCol: "#ffcfa0", sunI: 4.2 };
export const NIGHT_K: LightPreset = {
  ...LIGHTS.day, lit: [0.62, 0.68, 0.95], shade: [0.17, 0.18, 0.27], lift: [0.025, 0.03, 0.05], lambert: 0.3,
  charTint: [0.62, 0.66, 0.86], charShade: 0.8, fog: "#1c2238", fogNear: 300, fogFar: 3200, sunCol: "#a8b8ff", sunI: 1.1, actorShadow: false,
};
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

