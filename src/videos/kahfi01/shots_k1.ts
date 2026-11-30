// Part 1 shot list, timed to episodes/02-kahfi-1/voice.segments.json (VO 80.5 s at 30 fps; cuts land 0-3 frames
// before their words). Cameras are operated rigs (camrig.ts): every shot moves, holds only creep.
// World convention (QS 18:17): the cave mouth faces north (+z). The sun runs east (az 100) -> south, behind the
// massif (az 180) -> west (az 260), so it never shines into the cave; at sunrise and sunset it only grazes the face.
import { LightPreset } from "../ep01/lights";
import { rig, ease, Key, Cam, V3, orbitPt } from "./camrig";
import { pathAt } from "./terrain_k1";
import { DAY_K, DUSK_K, DAWN_K, NIGHT_K, MIST_K, TOWN_NIGHT_K, mixPreset } from "./presets_k1";

export const FPS = 30;
export const TOTAL = 2445;
export type SkyId = "day" | "sunrise" | "dusk" | "night" | "moonrise" | "morning" | "mist";
export type Env = {
  light: LightPreset; skyA: SkyId; skyB?: SkyId; skyU?: number; sunAz: number; sunEl: number; sunDisc?: number;
  moonAz?: number; moonEl?: number; moon?: number; stars: number; mist?: number; growth?: number; season?: number; dust?: number; fogCol?: string;
  /** boulder albedo multiplier (dusk: darker than the ground, or they read as pale glass) */
  rockK?: number;
  /** sky brightness multiplier (on-screen) and sun-disc gain */
  skyGain?: [number, number, number]; sunGain?: number;
  /** albedo saturation (night: low, so moonlight reads blue rather than purple) */
  sat?: number;
};
export type Member = { u: number; dx: number; walk: boolean };
export type ShotDef = {
  id: number; a: number; b: number; place: "range" | "gate" | "town"; grade: "day" | "golden"; xf?: number;
  cam: (f: number) => Cam; dof: (f: number) => { cInf: number; focus?: V3 }; env: (f: number, u: number) => Env;
  shadowAt?: V3; shadowR?: number; group?: (f: number) => Member[]; seated?: [number, number, number, number][]; youth?: boolean;
  /** sleepers lying across the cave floor: x, z, seed, flip (1 = head to the right) */
  lying?: [number, number, number, number][];
  /** their dog at the threshold (QS 18:18): x, z, flip */
  dog?: [number, number, number];
  /** wide view of the whole range: coarse terrain only (the near box and the cliff read as a patch from ~450 m) */
  wide?: boolean;
};

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const sm = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const add3 = (p: { x: number; y: number; z: number }, d: V3): V3 => [p.x + d[0], p.y + d[1], p.z + d[2]];
const still = (d: number) => ({ cInf: d }) as { cInf: number; focus?: V3 };

/** keys that follow the walking group along the path: camera `back` m behind the lead, `side` m to its right */
const follow = (f0: number, f1: number, u0: number, u1: number, back: number, side: number, up: number, ahead: number, fov: number, n = 5): Key[] => {
  const ks: Key[] = [];
  for (let i = 0; i <= n; i++) {
    const f = lerp(f0, f1, i / n), u = lerp(u0, u1, i / n), p = pathAt(u), q = pathAt(Math.min(1.08, u + 0.01));
    const dx = q.x - p.x, dz = q.z - p.z, L = Math.hypot(dx, dz) || 1, fx = dx / L, fz = dz / L;
    const cam = pathAt(Math.max(0, u - back / 54));
    ks.push({ f, pos: [cam.x - fz * side, Math.max(cam.y, p.y) + up, cam.z + fx * side], look: add3(pathAt(Math.min(1.08, u + ahead / 54)), [0, 1.1, 0]), fov, curve: ease.sineInOut });
  }
  return ks;
};
/** a point `back` m behind path position u, `side` m to the right of the walking direction (+ = east here), `up` m up */
const rel = (u: number, back: number, side: number, up: number): V3 => {
  const p = pathAt(u - back / 54), q = pathAt(u - back / 54 + 0.01), dx = q.x - p.x, dz = q.z - p.z, L = Math.hypot(dx, dz) || 1;
  return [p.x - (dz / L) * side, p.y + up, p.z + (dx / L) * side];
};
const groupAt = (f: number, f0: number, f1: number, u0: number, u1: number, n = 5): Member[] => {
  const base = lerp(u0, u1, clamp01((f - f0) / (f1 - f0))), dxs = [0.05, 0.42, -0.38, 0.3, -0.25];
  return Array.from({ length: n }, (_, i) => ({ u: base - 0.03 * i - 0.004 * ((i * 7) % 3), dx: dxs[i % 5], walk: true }));
};
/** seated shapes in the cave (x, z, seed, lean): placed so the frame edges cut some of them, never a countable row */
const SEATED: [number, number, number, number][] = [[-0.95, -4.4, 3, 0], [1.05, -3.5, 5, 0.05], [-0.15, -2.5, 8, -0.04], [1.9, -5.6, 11, 0]];
/** the sleepers (x, z, seed, flip): overlapping across the floor, deeper ones in the dark, never a clean row */
/** the dog lies on the threshold, left of the path the cameras take through the mouth */
const DOG: [number, number, number] = [-0.7, 0.3, 0];
const LYING: [number, number, number, number][] = [[-0.6, -4.2, 3, 0], [1.0, -5.0, 5, 1], [-1.3, -5.9, 8, 1], [1.5, -6.7, 11, 0], [-0.2, -7.4, 14, 0]];

/** the direction between two (az, el) directions, along the great circle (light changes never jump) */
const blendDir = (az1: number, el1: number, az2: number, el2: number, u: number): [number, number] => {
  const d = (az: number, el: number) => { const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180; return [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]; };
  const A = d(az1, el1), B = d(az2, el2), k = clamp01(u), v = A.map((x, i) => x + (B[i] - x) * k), L = Math.hypot(...v) || 1;
  return [((Math.atan2(v[0], v[2]) * 180) / Math.PI + 360) % 360, (Math.asin(v[1] / L) * 180) / Math.PI];
};
/** the moon over the north-east: it lights the north-facing cliff (QS 18:17 is about the sun, which never does) */
const MOON = { az: 28, el: 36 };
const NIGHT_SAT = 0.28;
/** dawn on the cliff with a soft terminator (shots 11-12): the grazing sun on the lumpy face broke into camouflage */
const DAWN_SOFT = { ...DAWN_K, term: 0.45, shade: [0.64, 0.52, 0.48] as [number, number, number] };
/** the years time-lapse (shot 10): a dimmer moon and a brighter open shade by day */
const NIGHT_TL = { ...NIGHT_K, lit: [1.0, 1.15, 1.6] as [number, number, number], shade: [0.3, 0.34, 0.5] as [number, number, number] };
const DAY_TL = { ...DAY_K, lit: [1.3, 1.16, 1.04] as [number, number, number], shade: [1.12, 0.99, 0.9] as [number, number, number], lift: [0.08, 0.07, 0.07] as [number, number, number] };
// sky / light helpers
const night = (o: Partial<Env> = {}): Env => ({ light: NIGHT_K, skyA: "night", sunAz: MOON.az, sunEl: MOON.el, moonAz: MOON.az, moonEl: MOON.el, moon: 1, stars: 1, mist: 0.35, sat: NIGHT_SAT, ...o });
const dusk = (o: Partial<Env> = {}): Env => ({ light: DUSK_K, skyA: "dusk", sunAz: 262, sunEl: 7, stars: 0, mist: 0.15, ...o });
const dawn = (o: Partial<Env> = {}): Env => ({ light: DAWN_K, skyA: "sunrise", sunAz: 86, sunEl: 6, stars: 0, mist: 0.5, ...o });

const DEFS: Omit<ShotDef, "id">[] = [
  // 1 · 0.00-3.90 "Tau nggak sih, kisah Ashabul Kahfi itu dibuka Allah dengan sebuah pertanyaan."
  // the night sky full of stars; the camera cranes down onto the moonlit massif
  { a: 0, b: 117, place: "range", grade: "day", xf: 10, shadowAt: [0, 20, -40], shadowR: 160,
    cam: rig([{ f: -8, pos: [30, 22, 150], look: [-60, 900, -1400], fov: 50 },
      { f: 117, pos: [14, 9, 78], look: [0, 26, -40], fov: 44, curve: ease.smoother, via: [26, 20, 120] }], { chase: 7, hand: 0.04, seed: 1 }),
    dof: () => still(0), env: () => night() },
  // 2 · 3.90-9.67 "Apakah engkau mengira ... yang menakjubkan?" (18:9)  a slow dolly to the cave mouth under the moon
  { a: 117, b: 290, place: "range", grade: "day", xf: 10, shadowAt: [0, 0, 6], shadowR: 30,
    cam: rig([{ f: 112, pos: [7, 3.8, 36], look: [0, 2.2, 0], fov: 40 },
      { f: 290, pos: [1.1, 1.65, 8.5], look: [0, 1.3, 0], fov: 36, curve: ease.cubicInOut, via: [5.5, 2.2, 18] }], { chase: 8, hand: 0.02, seed: 2 }),
    dof: () => ({ cInf: 5, focus: [0, 1.3, 0] }), env: () => night() },
  // 3 · 9.67-14.97 "Kata Ibnu Katsir ... langit, bumi, siang dan malam ..."  time-lapse: a day passes over the range
  // while the camera orbits the massif (sun east -> behind -> west, dusk, stars, moonrise)
  { a: 290, b: 449, place: "range", grade: "day", xf: 8, shadowAt: [0, 60, -260], shadowR: 1100, wide: true,
    cam: (() => { const C: V3 = [0, 60, -120]; return rig([
      { f: 285, pos: orbitPt(C, 30, 460, 200), look: [0, 196, -260], fov: 46 },
      { f: 449, pos: orbitPt(C, -24, 440, 236), look: [0, 186, -260], fov: 44, curve: ease.linear, via: orbitPt(C, 3, 470, 226) }], { chase: 6, hand: 0.05, seed: 3 }); })(),
    dof: () => still(0),
    env: (f, u) => {
      const d = clamp01(u / 0.62), el = -4 + 62 * Math.sin(Math.PI * d), az = 100 + 160 * d;
      const toDusk = sm((d - 0.72) / 0.28), toNight = sm((u - 0.62) / 0.22);
      const light = mixPreset(mixPreset(DAY_K, DUSK_K, toDusk), NIGHT_K, toNight);
      const moonEl = lerp(-6, 24, sm((u - 0.66) / 0.34)), [lAz, lEl] = blendDir(az, Math.max(2, el), 160, Math.max(4, moonEl), toNight);
      return { light, skyA: toNight > 0 ? "dusk" : "day", skyB: toNight > 0 ? "night" : "dusk", skyU: toNight > 0 ? toNight : toDusk,
        sunAz: lAz, sunEl: lEl, stars: sm((u - 0.72) / 0.2), sat: lerp(1.04, NIGHT_SAT, toNight),
        moonAz: 160, moonEl, moon: sm((u - 0.68) / 0.12), mist: 0.2 * toNight };
    } },
  // 4 · 14.97-18.57 "Mereka siapa? Al-Qur'an cuma nyebut al-fityah, anak-anak muda."  the young men from behind, on
  // the path at dusk; boulders and the frame keep the count unreadable
  { a: 449, b: 557, place: "range", grade: "day", xf: 10, shadowAt: [8, -8, 30], shadowR: 26,
    // the camera swings from behind-left to behind-right of the group while rising (a straight follow at their pace
    // read as a still frame), then cranes up toward the far cliff
    cam: rig([
      { f: 444, pos: rel(0.205, 11, 2.6, 0.7), look: rel(0.155, 0, 0, 1.0), fov: 36 },
      { f: 500, pos: rel(0.24, 9.5, -0.4, 1.05), look: rel(0.19, 0, 0, 1.05), fov: 37, curve: ease.sineInOut },
      { f: 540, pos: rel(0.265, 8.5, -2.4, 1.7), look: rel(0.215, 0, 0, 1.2), fov: 38, curve: ease.sineInOut },
      { f: 564, pos: rel(0.275, 8.5, -2.6, 5.2), look: [2.5, 6, 6], fov: 40, curve: ease.cubicInOut }], { chase: 7, hand: 0.03, seed: 4 }),
    group: (f) => groupAt(f, 444, 560, 0.205, 0.275),
    dof: (f) => { const p = pathAt(lerp(0.205, 0.272, clamp01((f - 449) / 108)) - 0.06); return { cInf: 7, focus: [p.x, p.y + 1.3, p.z] }; },
    env: () => dusk({ rockK: 0.62 }) },
  // 5 · 18.57-22.77 "Nama mereka, rajanya, kotanya, nggak disebut ..."  a town gate in mist: the camera pushes in,
  // the gate fades and the focus lets go (what is not told stays out of the picture)
  { a: 557, b: 683, place: "gate", grade: "day", xf: 12, shadowAt: [0, 0, -20], shadowR: 50,
    cam: rig([{ f: 550, pos: [-0.6, 1.6, 24], look: [0, 3.2, -30], fov: 40 }, { f: 683, pos: [0.3, 2.0, 7], look: [0, 3.6, -30], fov: 38, curve: ease.cubicInOut }], { chase: 8, hand: 0.03, seed: 5 }),
    dof: (f) => ({ cInf: lerp(0, 14, sm((f - 625) / 50)), focus: [0, 2, 3] }),
    env: (f, u) => ({ light: { ...MIST_K, fogNear: 8, fogFar: lerp(260, 34, sm((u - 0.25) / 0.75)) }, skyA: "mist", sunAz: 35, sunEl: 34, stars: 0 }) },
  // 6 · 22.77-25.57 "Jadi di seri ini, kita pegang yang pasti aja."  morning: a crane down the cliff to the cave mouth
  { a: 683, b: 767, place: "range", grade: "day", xf: 12, shadowAt: [0, 4, 0], shadowR: 50,
    cam: rig([{ f: 676, pos: [34, 52, 96], look: [0, 14, -6], fov: 44 }, { f: 767, pos: [9, 5.5, 26], look: [0, 1.6, 0], fov: 40, curve: ease.cubicInOut, via: [26, 22, 64] }], { chase: 7, hand: 0.03, seed: 6 }),
    dof: () => still(0), env: () => ({ light: DAY_K, skyA: "day", sunAz: 84, sunEl: 24, stars: 0, mist: 0.1 }) },
  // 7 · 25.57-32.27 "Mereka ninggalin kaumnya ... Mereka berdoa."  following them up the last of the path at dusk;
  // the camera rises at the end as they go into the dark mouth
  { a: 767, b: 968, place: "range", grade: "day", shadowAt: [1, 0, 6], shadowR: 24,
    cam: rig([...follow(762, 900, 0.86 - 0.06, 0.985 - 0.06, 0.8, -1.0, 1.5, 5, 40, 4),
      { f: 968, pos: [1.6, 2.4, 9.5], look: [0, 1.3, -1.5], fov: 38, curve: ease.cubicInOut }], { chase: 6, hand: 0.03, seed: 7 }),
    group: (f) => groupAt(f, 762, 968, 0.86, 1.08, 6),   // the lead ones are already inside the dark mouth: never all in frame
    dof: (f) => ({ cInf: 7, focus: f < 900 ? (() => { const p = pathAt(lerp(0.86, 1.08, (f - 762) / 206)); return [p.x, p.y + 1.2, p.z] as V3; })() : [0, 1.3, 0] }),
    env: () => dusk({ sunAz: 258, sunEl: 9 }) },
  // 8 · 32.27-39.33 du'a (18:10)  inside the cave, looking out at the bright mouth; seated dark shapes in front
  { a: 968, b: 1180, place: "range", grade: "day", shadowAt: [0, 0, 0], shadowR: 22,
    cam: rig([{ f: 968, pos: [0.42, 1.02, -8.9], look: [0, 1.45, 1], fov: 42 }, { f: 1180, pos: [0.3, 1.1, -7.4], look: [0, 1.4, 1], fov: 40, curve: ease.smoother }], { chase: 8, hand: 0.012, seed: 8 }),
    seated: SEATED, dof: () => ({ cInf: 6, focus: [0, 1.3, 0] }), env: () => dusk({ sunAz: 258, sunEl: 8 }) },
  // 9 · 39.33-48.0 "Lalu Allah berfirman, 'Maka Kami tutup telinga mereka ...' ... Bertahun-tahun."  reverse angle:
  // the camera backs out of the cave facing the sleepers, through the mouth into the night; the sound thins to silence
  { a: 1180, b: 1440, place: "range", grade: "day", xf: 10, shadowAt: [0, 0, 2], shadowR: 24,
    // a high arc from left to right while backing out: the sleepers fill the frame and slide past (straight back along
    // the axis read as a still, mostly black frame)
    cam: rig([{ f: 1180, pos: [-1.0, 2.0, -1.8], look: [0.3, 0.25, -5.8], fov: 44 },
      { f: 1300, pos: [0.9, 2.25, 1.9], look: [0, 0.45, -5], fov: 42, curve: ease.sineInOut, via: [0.2, 2.3, -0.2] },
      { f: 1440, pos: [1.1, 2.3, 12.5], look: [0, 1.2, -2], fov: 40, curve: ease.cubicInOut }], { chase: 7, hand: 0.015, seed: 9 }),
    lying: LYING, dog: DOG, dof: (f) => ({ cInf: lerp(7, 3, sm((f - 1260) / 120)), focus: [0, 0.6, -4.5] }),
    env: (f, u) => { const k = sm((u - 0.15) / 0.6), [lAz, lEl] = blendDir(262, 6, MOON.az, MOON.el, k);
      return { light: mixPreset(DUSK_K, NIGHT_K, k), skyA: "dusk", skyB: "night", skyU: k, sat: lerp(1.04, NIGHT_SAT, k),
      sunAz: lAz, sunEl: lEl, moonAz: MOON.az, moonEl: MOON.el, moon: sm((u - 0.6) / 0.3), stars: sm((u - 0.55) / 0.35), mist: 0.3 * k }; } },
  // 10 · 48.0-56.0 "Kemudian Kami bangunkan mereka ... berapa lamanya mereka tinggal."  years pass outside the mouth:
  // days and nights race, plants grow over the rock, seasons turn; it settles on a quiet dawn
  { a: 1440, b: 1680, place: "range", grade: "golden", xf: 10, shadowAt: [0, 2, 8], shadowR: 46, dog: DOG,
    cam: rig([{ f: 1435, pos: [5.5, 2.6, 17], look: [0, 1.6, 0], fov: 40 }, { f: 1680, pos: [1.7, 1.6, 6.8], look: [0, 1.35, 0], fov: 38, curve: ease.smoother, via: [4.6, 1.9, 10] }], { chase: 7, hand: 0.02, seed: 10 }),
    dof: () => ({ cInf: 4, focus: [0, 1.3, 0] }),
    env: (f, u) => {
      const cyc = clamp01(u / 0.82) * 3.0, ph = cyc % 1, settle = sm((u - 0.8) / 0.18);
      // day and night over ~9 frames each way (2 frames flickered), and the time-lapse's own presets: a north face in open
      // shade by day must stay brighter than the same face under the moon
      const el = 58 * Math.sin(2 * Math.PI * ph - 0.25), day = sm(el / 48 + 0.5);
      const L = mixPreset(mixPreset(NIGHT_TL, DAY_TL, day), DAWN_K, settle);
      // the light keeps the moon's direction all through the years: swinging it from the western sun to the north-east
      // moon flipped the whole cliff face from shadow to lit in one frame. By day the face is in open shade either way
      // (DAY_TL lit = its shade, no direct sun on it, QS 18:17), so only the colours turn from day to night
      const [lAz, lEl] = blendDir(MOON.az, MOON.el, 86, 6, settle);
      return { light: L, skyA: day > 0.5 ? "day" : "night", skyB: settle > 0 ? "sunrise" : day > 0.5 ? "night" : "day", skyU: settle > 0 ? settle : day > 0.5 ? 1 - day : day,
        sunAz: lAz, sunEl: lEl, sat: lerp(lerp(0.22, 1.04, day), 1.04, settle), stars: (1 - day) * (1 - settle), moonAz: MOON.az, moonEl: MOON.el, moon: (1 - day) * (1 - settle) * 0.8,
        growth: 0.15 + 0.85 * sm(u / 0.75), season: 0.5 - 0.5 * Math.cos(2 * Math.PI * cyc * 0.66), mist: 0.4 * settle };
    } },
  // 11 · 56.0-58.53 "Empat ayat ini ringkasan seluruh kisahnya."  dawn: the camera cranes up and away from the cliff
  // the dog stays at the threshold (it was there at the end of shot 10; without it here it faded out in the dissolve)
  { a: 1680, b: 1756, place: "range", grade: "golden", shadowAt: [0, 20, -30], shadowR: 140, dog: DOG,
    cam: rig([{ f: 1680, pos: [8, 5, 24], look: [0, 4, 0], fov: 42 }, { f: 1756, pos: [34, 52, 128], look: [0, 30, -40], fov: 44, curve: ease.cubicInOut, via: [22, 18, 70] }], { chase: 6, hand: 0.03, seed: 11 }),
    // a soft terminator: the grazing dawn sun on the lumpy cliff broke into purple and orange camouflage patches
    dof: () => still(0), env: () => dawn({ sunEl: 5, growth: 1, light: DAWN_SOFT }) },
  // 12 · 58.53-66.67 "Nabi Muhammad ﷺ bersabda, 'Siapa yang menghafal ... dari Dajjal.'"  nobody on screen: the camera
  // keeps rising and turns to the sunrise over the eastern ridge; the name appears only as calligraphy (overlay)
  { a: 1756, b: 2000, place: "range", grade: "golden", xf: 10, shadowAt: [0, 20, -30], shadowR: 160,
    cam: rig([{ f: 1756, pos: [34, 52, 128], look: [0, 30, -40], fov: 44 },
      { f: 1850, pos: [44, 70, 160], look: [700, 150, -140], fov: 46, curve: ease.sineInOut },
      { f: 2000, pos: [50, 80, 176], look: [760, 182, -170], fov: 45, curve: ease.smoother }], { chase: 4.5, hand: 0.04, seed: 12 }),
    // the sky darker and warmer so the sunrise reads as gold, not a blown-out white, behind the calligraphy; the cliff in the
    // first frames keeps shot 11's soft terminator, easing back to plain dawn light by the time the camera has turned
    dof: () => still(0), env: (f, u) => dawn({ sunAz: 102, sunEl: lerp(3, 11, u), sunDisc: 1, mist: 0.55, growth: 1, skyGain: [0.9, 0.76, 0.58], sunGain: 1.4,
      light: mixPreset(DAWN_SOFT, DAWN_K, sm((f - 1764) / 34)) }) },
  // 13 · 66.67-70.10 "Doa anak-anak muda tadi itu ayat kesepuluh, ayat terakhirnya."  the cave from inside at dawn,
  // the seated shapes again; no sunlight comes in (18:17), only the bright mouth
  { a: 2000, b: 2103, place: "range", grade: "golden", shadowAt: [0, 0, 0], shadowR: 22,
    cam: rig([{ f: 2000, pos: [-0.5, 0.85, -8.2], look: [0.1, 1.4, 1], fov: 44 }, { f: 2103, pos: [-0.2, 0.95, -6.9], look: [0, 1.4, 1], fov: 42, curve: ease.smoother }], { chase: 8, hand: 0.012, seed: 13 }),
    lying: LYING, dog: DOG, dof: () => ({ cInf: 6, focus: [0, 1.0, -1] }), env: () => dawn({ growth: 1 }) },
  // 14 · 70.10-77.27 "Jadi kalau iman kamu lagi kerasa kejepit, tiru mereka. Yang pertama diminta ..."  today: a young
  // man stands with his eyes closed by a small mosque at night; the camera circles him
  { a: 2103, b: 2318, place: "town", grade: "day", xf: 12, shadowAt: [0, 0, -6], shadowR: 24,
    cam: (() => { const C: V3 = [0, 1.25, -4]; return rig([
      { f: 2103, pos: orbitPt(C, 48, 4.6, 1.55), look: [0, 1.3, -4], fov: 36 },
      { f: 2318, pos: orbitPt(C, -42, 3.9, 1.4), look: [0, 1.25, -4], fov: 34, curve: ease.sineInOut, via: orbitPt(C, 3, 4.7, 1.5) }], { chase: 8, hand: 0.015, seed: 14 }); })(),
    youth: true, dof: () => ({ cInf: 11, focus: [0, 1.3, -4] }),
    env: () => ({ light: TOWN_NIGHT_K, skyA: "night", sunAz: 210, sunEl: 32, stars: 0.7, moonAz: 210, moonEl: 30, moon: 0.9, sat: 0.62 }) },
  // 15 · 77.27-81.5 "Kenapa mereka sampai harus lari? Itu part dua."  back at the cave at dawn: into the dark mouth
  { a: 2318, b: TOTAL, place: "range", grade: "golden", shadowAt: [0, 0, 4], shadowR: 24, dog: DOG,
    cam: rig([{ f: 2318, pos: [3.2, 2.0, 15], look: [0, 1.4, 0], fov: 40 }, { f: TOTAL, pos: [0.1, 1.3, -0.6], look: [0, 1.15, -8], fov: 40, curve: ease.cubicInOut }], { chase: 7, hand: 0.015, seed: 15 }),
    dof: () => ({ cInf: 4, focus: [0, 1.3, -1] }), env: () => dawn({ growth: 1, mist: 0.4 }) },
];
export const SHOTS: ShotDef[] = DEFS.map((d, i) => ({ ...d, id: i + 1 }));
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const shotById = (id: number) => SHOTS[id - 1];
/** layers at frame f: the base shot, plus the next one fading in during its crossfade (`xf` frames centred on its start) */
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = SHOTS[s.id - 2]?.xf;
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};
