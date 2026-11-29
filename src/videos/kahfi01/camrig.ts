// An operated camera for three.js shots, after the onetake camera grammar (its method, not its code: onetake is
// PolyForm Noncommercial). Every value is a pure function of the frame, so the shutter can sample it at f +- 0.25.
//   legs    keys {f, pos, look, fov, roll?, via?, curve?}: each leg has its own curve. cubicInOut for legs that start and
//           stop at rest, sineInOut to follow something, expoInOut to whip to a landing, smoother for long glides.
//           `via` bends the leg through a control point (crane arcs, orbits).
//   chase   the look target is chased by a critically damped spring (an operator who lags, leans and settles) instead
//           of being glued to the keyed point. Integrated from the shot's first frame at 240 Hz: deterministic.
//   lean    roll follows the sideways speed of the look target (4 deg cap), so lateral moves bank like a real rig.
//   hand    a slow two-sine float, a few cm, damped during whips. "Active" never means dead still: a hold is a key pair
//           that still differs (creep), the hand keeps breathing on top.
import * as THREE from "three";

export type V3 = [number, number, number];
export type Curve = (u: number) => number;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const ease = {
  linear: (u: number) => u,
  smoother: (u: number) => u * u * u * (u * (u * 6 - 15) + 10),
  sineInOut: (u: number) => -(Math.cos(Math.PI * u) - 1) / 2,
  cubicInOut: (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
  quintInOut: (u: number) => (u < 0.5 ? 16 * u ** 5 : 1 - Math.pow(-2 * u + 2, 5) / 2),
  expoOut: (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : (1 - Math.pow(2, -10 * u)) / (1 - Math.pow(2, -10))),
  expoInOut: (u: number) => {
    const i = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : (Math.pow(2, 10 * x) - 1) / 1023);
    return u < 0.5 ? i(2 * u) / 2 : 1 - i(2 - 2 * u) / 2;
  },
  cubicOut: (u: number) => 1 - Math.pow(1 - u, 3),
};

export type Key = { f: number; pos: V3; look: V3; fov: number; roll?: number; via?: V3; curve?: Curve };
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
export type RigOpts = { chase?: number; hand?: number; lean?: number; seed?: number };

const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const lerp3 = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const bez = (a: V3, c: V3, b: V3, u: number): V3 => lerp3(lerp3(a, c, u), lerp3(c, b, u), u);

/** the keyed (un-operated) camera at frame f */
export const keyed = (ks: Key[], f: number): Cam & { whip: number } => {
  const k0 = ks[0];
  if (f <= k0.f) return { pos: k0.pos, look: k0.look, fov: k0.fov, roll: k0.roll ?? 0, whip: 0 };
  for (let i = 0; i < ks.length - 1; i++) {
    const A = ks[i], B = ks[i + 1];
    if (f <= B.f) {
      const curve = B.curve ?? ease.cubicInOut, u = curve(clamp01((f - A.f) / (B.f - A.f)));
      const pos = B.via ? bez(A.pos, B.via, B.pos, u) : lerp3(A.pos, B.pos, u);
      return { pos, look: lerp3(A.look, B.look, u), fov: lerp(A.fov, B.fov, u), roll: lerp(A.roll ?? 0, B.roll ?? 0, u),
        whip: B.curve === ease.expoInOut ? Math.sin(Math.PI * clamp01((f - A.f) / (B.f - A.f))) : 0 };
    }
  }
  const z = ks[ks.length - 1];
  return { pos: z.pos, look: z.look, fov: z.fov, roll: z.roll ?? 0, whip: 0 };
};

/** an operated camera: rig(keys, opts)(f) */
export const rig = (ks: Key[], o: RigOpts = {}) => {
  const omega = o.chase ?? 9, hand = o.hand ?? 0.025, leanK = o.lean ?? 1, seed = o.seed ?? 1;
  const f0 = ks[0].f, HZ = 240;
  // spring-chased look target, cached per frame step (pure: always integrated from f0 with the same step)
  const cache = new Map<number, { x: V3; v: V3 }>();
  const chased = (f: number) => {
    const steps = Math.max(0, Math.round(((f - f0) / 30) * HZ));
    const key = steps;
    if (cache.has(key)) return cache.get(key)!;
    let s = 0, st = { x: [...keyed(ks, f0).look] as V3, v: [0, 0, 0] as V3 };
    for (const [k, val] of cache) if (k <= steps && k > s) { s = k; st = { x: [...val.x] as V3, v: [...val.v] as V3 }; }
    const dt = 1 / HZ;
    for (let i = s; i < steps; i++) {
      const tgt = keyed(ks, f0 + ((i + 1) / HZ) * 30).look;
      for (let a = 0; a < 3; a++) {                         // critically damped: x'' = w^2 (tgt - x) - 2 w x'
        const acc = omega * omega * (tgt[a] - st.x[a]) - 2 * omega * st.v[a];
        st.v[a] += acc * dt; st.x[a] += st.v[a] * dt;
      }
      if ((i + 1) % 8 === 0) cache.set(i + 1, { x: [...st.x] as V3, v: [...st.v] as V3 });
    }
    cache.set(steps, st);
    return st;
  };
  return (f: number): Cam => {
    const k = keyed(ks, f), c = chased(f), t = f / 30;
    // lean: sideways speed of the look point relative to the view direction
    const fwd = new THREE.Vector3(c.x[0] - k.pos[0], 0, c.x[2] - k.pos[2]).normalize();
    const side = new THREE.Vector3(-fwd.z, 0, fwd.x);
    const vs = (c.v[0] * side.x + c.v[2] * side.z) / Math.max(2, Math.hypot(c.x[0] - k.pos[0], c.x[2] - k.pos[2]));
    const lean = Math.max(-4, Math.min(4, -vs * 40 * leanK));
    const h = hand * (1 - 0.8 * k.whip), ph = seed * 1.7;
    const hx = h * (Math.sin(1.7 * t + ph) + 0.6 * Math.sin(2.9 * t + 1 + ph));
    const hy = h * (Math.sin(1.3 * t + 2 + ph) + 0.5 * Math.sin(3.3 * t + ph));
    return {
      pos: [k.pos[0] + hx, k.pos[1] + hy, k.pos[2] + 0.5 * hx],
      look: [c.x[0] + 1.5 * hx, c.x[1] + 1.5 * hy, c.x[2]],
      fov: k.fov, roll: k.roll + lean,
    };
  };
};

/** a point on a horizontal circle around c: angle in degrees (0 = +z), radius r, height y */
export const orbitPt = (c: V3, deg: number, r: number, y: number): V3 => {
  const a = THREE.MathUtils.degToRad(deg);
  return [c[0] + Math.sin(a) * r, y, c[2] + Math.cos(a) * r];
};

export const applyCam = (cam: THREE.PerspectiveCamera, c: Cam) => {
  cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look);
  if (c.roll) cam.rotateZ(THREE.MathUtils.degToRad(c.roll));
  cam.fov = c.fov; cam.near = 0.1; cam.far = 6000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
};
