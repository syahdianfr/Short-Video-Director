// Ground for part 1: a rock massif with a cliff and a cave mouth at the origin, a ledge in front of the mouth, a slope
// down to a valley, and far ranges. Everything is a pure function of (x, z) so cameras and cards can sit on it.
//   cliff line   zc(x): the cliff face; the mouth is at x = 0, zc(0) = 0, the face recedes at the sides
//   massif       behind the cliff (z < zc - BAND): high rock, ridged far back
//   front        in front (z > zc): a ledge, then the slope, the valley and the far ranges
// The near terrain skips the triangles inside the band between front and massif: the cliff mesh is that face, with
// the cave mouth cut out of it, and the cave tube runs back into the rock below the massif surface.
import * as THREE from "three";

// ---------------- value noise ----------------
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x: number, y: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
export const fbm = (x: number, y: number, oct = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f); f *= 2.03; a *= 0.5; } return s; };
export const ridged = (x: number, y: number, oct = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * (1 - Math.abs(2 * vnoise(x * f, y * f) - 1)) ** 2; f *= 2.1; a *= 0.5; } return s; };
const sm = (x: number) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };

export const BAND = 1.6;
export const zc = (x: number) => -0.0042 * x * x + 0.8 * (fbm(x * 0.05, 3.1) - 0.5) * sm(Math.abs(x) / 8);
export const massifY = (x: number, z: number) => {
  const back = Math.max(0, zc(x) - z);
  return 44 + 20 * fbm(x * 0.018 + 4, z * 0.018) + 9 * sm(back / 8) + ridged(x * 0.0045 + 1.3, z * 0.0045) * 190 * sm((back - 20) / 160);
};
/** in front of the cliff */
export const frontY = (x: number, z: number) => {
  const d = z - zc(x), r = Math.hypot(x, z);
  const ledge = sm((d - 7) / 6), side = sm((Math.abs(x) - 10) / 14);
  let y = 0.18 * (fbm(x * 0.3, z * 0.3) - 0.5);
  const fall = Math.max(0, d - 7) * (1 - 0.5 * side) + Math.max(0, Math.abs(x) - 12) * 0.25 * sm(d / 10);
  y -= fall * 0.36 * ledge + 0.0016 * fall * fall;
  y = Math.max(y, -62 + 6 * fbm(x * 0.01, z * 0.01));
  y += 6 * (fbm(x * 0.04, z * 0.04) - 0.5) * sm((d - 10) / 30);
  y += ridged(x * 0.0022 + 7, z * 0.0022) * 330 * sm((r - 650) / 700);
  return y;
};
export const groundY = (x: number, z: number) => (z >= zc(x) ? frontY(x, z) : z <= zc(x) - BAND ? massifY(x, z) : frontY(x, z));

/** the near terrain (fine) or the far terrain (coarse, sunk under the near box) */
export const terrainGeo = (size: number, segs: number, near: boolean, NEAR = 100) => {
  const g = new THREE.PlaneGeometry(size, size, segs, segs); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  const inBand = new Uint8Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), c = zc(x);
    let y = z >= c ? frontY(x, z) : z <= c - BAND ? massifY(x, z) : NaN;
    if (Number.isNaN(y)) { inBand[i] = 1; y = frontY(x, c); }
    if (!near && Math.abs(x) < NEAR - 4 && Math.abs(z) < NEAR - 4) y -= 40;
    p.setY(i, y);
  }
  // drop the triangles that cross the cliff band (the cliff mesh is that face)
  if (near) {
    const idx = g.index!.array as ArrayLike<number>, keep: number[] = [];
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t], b = idx[t + 1], c = idx[t + 2];
      const za = [a, b, c].map((v) => p.getZ(v) - zc(p.getX(v)));
      const front = za.filter((d) => d >= 0).length, back = za.filter((d) => d <= -BAND).length;
      if (inBand[a] || inBand[b] || inBand[c] || (front && back)) continue;
      keep.push(a, b, c);
    }
    g.setIndex(keep);
  }
  g.computeVertexNormals();
  return g;
};

// ---------------- the cliff face with the mouth cut out ----------------
/** mouth outline: a superellipse arch on the ground, half-width W, height Hm */
export const MOUTH = { W: 1.45, H: 2.5, n: 2.15 };
export const inMouth = (x: number, y: number, grow = 0) => {
  if (y < -0.2) return false;
  const W = MOUTH.W + grow, H = MOUTH.H + grow;
  return Math.pow(Math.abs(x) / W, MOUTH.n) + Math.pow(Math.max(0, y) / H, MOUTH.n) < 1;
};
/** the cliff surface depth at (x, y): strata relief that fades out round the mouth so the rim meets the cave exactly */
export const cliffZ = (x: number, y: number) => {
  const dm = Math.hypot(x / 1.4, (y - 1.1) / 1.6), mask = sm((dm - 1.6) / 3.5);
  const strata = 0.35 * Math.sin(y * 1.9 + 3 * fbm(x * 0.07, y * 0.05)) + 0.9 * (fbm(x * 0.09 + 2, y * 0.11) - 0.5);
  const lean = -0.6 * sm((y - 6) / 40);
  return zc(x) + Math.min(0.15, (strata + lean) * mask) - 0.15 * mask;
};
export const mouthPt = (th: number, grow = 0): [number, number] => {   // th 0 (right foot) .. PI (left foot)
  const c = Math.cos(th), s = Math.sin(th), e = 2 / MOUTH.n;
  return [(MOUTH.W + grow) * Math.sign(c) * Math.abs(c) ** e, (MOUTH.H + grow) * Math.abs(s) ** e];
};
const HOLE = { x: 3, y: 4 };   // the coarse cliff leaves this box open; the mouth patch fills it round the mouth
export const ARC_N = 56;
export const cliffGeo = (X = 100, segX = 400, segY = 160) => {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const cols = segX + 1, rows = segY + 1, J = 28;   // rows 0..J every 0.5 m from y = -4, then stretched to the top
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = -X + (2 * X * i) / segX, top = massifY(x, zc(x) - BAND - 0.5) + 1.5;
    const y = j <= J ? -4 + 0.5 * j : 10 + ((top - 10) * (j - J)) / (segY - J);
    pos.push(x, y, cliffZ(x, y)); uv.push(x / 15, y / 11);
  }
  for (let j = 0; j < segY; j++) for (let i = 0; i < segX; i++) {
    const a = j * cols + i, b = a + 1, c = a + cols, d = c + 1;
    const cx = (pos[a * 3] + pos[d * 3]) / 2, cy = (pos[a * 3 + 1] + pos[d * 3 + 1]) / 2;
    if (Math.abs(cx) < HOLE.x && cy > 0 && cy < HOLE.y) continue;
    idx.push(a, b, c, b, d, c);   // counter-clockwise seen from +z: the face looks out of the rock
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
};
/** the rock round the mouth: rows from the exact mouth outline out to the open box in the coarse cliff */
export const mouthPatchGeo = (rowsN = 18) => {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const box = (th: number): [number, number] => {
    const c = Math.cos(th), s = Math.sin(th), t = Math.min(Math.abs(c) > 1e-6 ? HOLE.x / Math.abs(c) : 1e9, s > 1e-6 ? HOLE.y / s : 1e9);
    return [c * t, s * t];
  };
  for (let r = 0; r <= rowsN; r++) {
    const v = r / rowsN, w = v ** 1.35;
    for (let k = 0; k <= ARC_N; k++) {
      const th = (Math.PI * k) / ARC_N, m = mouthPt(th), b = box(th);
      const x = m[0] + (b[0] - m[0]) * w, y = m[1] + (b[1] - m[1]) * w;
      const lip = 0.12 * Math.sin(Math.PI * Math.min(1, v * 2.5)) * (1 - v);   // a rounded rock lip round the opening
      pos.push(x, y, cliffZ(x, y) + lip); uv.push(x / 15, y / 11);
    }
  }
  const cols = ARC_N + 1;
  for (let r = 0; r < rowsN; r++) for (let k = 0; k < ARC_N; k++) {
    const a = r * cols + k, b = a + 1, c = a + cols, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
};

// ---------------- the cave: a lofted tube from the mouth into the rock, closed at the back ----------------
export const CAVE_DEPTH = 12.5;
export const caveProfile = (z: number) => {           // half-width, height at depth z (z <= 0)
  const d = -z;
  const w = d < 1.6 ? MOUTH.W + 0.5 * sm(d / 1.6) : d < 9.5 ? 1.97 + 2.3 * sm((d - 1.6) / 2.5) : 4.27 * (1 - 0.88 * sm((d - 9.5) / 3));
  const h = d < 1.6 ? MOUTH.H + 0.33 * sm(d / 1.6) : d < 9.5 ? 2.83 + 1.1 * sm((d - 1.6) / 3) : 3.93 * (1 - 0.7 * sm((d - 9.5) / 3));
  return { w, h };
};
export const caveGeo = (ringN = 60, arcN = ARC_N) => {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let r = 0; r <= ringN; r++) {
    const z = -((CAVE_DEPTH * r) / ringN), { w, h } = caveProfile(z);
    for (let k = 0; k <= arcN; k++) {
      const th = (Math.PI * k) / arcN, c = Math.cos(th), s = Math.sin(th), e = 2 / MOUTH.n;
      if (r === 0) { const m = mouthPt(th); pos.push(m[0], m[1], cliffZ(m[0], m[1])); uv.push(k / 6, 0); continue; }
      let x = w * Math.sign(c) * Math.abs(c) ** e, y = h * Math.abs(s) ** e;
      const n = 0.22 * (fbm(x * 0.9 + 5, z * 0.9 + y * 0.7) - 0.5) * sm(-z / 1.2);
      x += n * Math.sign(c) * 1.2; y += n;
      pos.push(x, Math.max(-0.05, y - 0.05), z); uv.push(k / 6, z / 2);
    }
  }
  const cols = arcN + 1;
  for (let r = 0; r < ringN; r++) for (let k = 0; k < arcN; k++) {
    const a = r * cols + k, b = a + 1, c = a + cols, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  // close the back: a fan from the last ring to a point a little further in
  const last = ringN * cols, tip = pos.length / 3;
  pos.push(0, 0.6, -CAVE_DEPTH - 0.4); uv.push(0, -CAVE_DEPTH / 2);
  for (let k = 0; k < arcN; k++) idx.push(last + k, last + k + 1, tip);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(caveShade(pos), 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
};

/** how much daylight reaches a point inside the cave: 1 at the mouth, deep shade a few metres in (the massif above is
 *  only a surface, so the sun's shadow map cannot darken the inside on its own) */
export const caveAO = (z: number, y = 1) => 0.24 + 0.76 * (1 - sm(-z / 3.2)) ** 1.6 * (0.85 + 0.15 * Math.min(1, y / 2));
const caveShade = (pos: number[]) => {
  const c: number[] = [];
  for (let i = 0; i < pos.length; i += 3) { const k = caveAO(pos[i + 2], pos[i + 1]); c.push(k, k * 0.97, k * 0.95); }
  return c;
};
export const shadeByCave = (g: THREE.BufferGeometry) => {
  const p = g.attributes.position as THREE.BufferAttribute, arr: number[] = [];
  for (let i = 0; i < p.count; i++) arr.push(p.getX(i), p.getY(i), p.getZ(i));
  g.setAttribute("color", new THREE.Float32BufferAttribute(caveShade(arr), 3));
  return g;
};

/** the path up to the mouth (world xz), with ground heights */
export const PATH: [number, number][] = [[16, 52], [11, 40], [6.5, 30], [4.5, 22], [2.2, 14], [0.8, 7], [0.1, 1.2]];
let CURVE: THREE.CatmullRomCurve3 | null = null;
/** a point on the path (u 0..1, arc-length); past 1 the walkers go on into the cave along -z */
export const pathAt = (u: number): THREE.Vector3 => {
  CURVE ??= new THREE.CatmullRomCurve3(PATH.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal");
  if (u > 1) { const e = CURVE.getPointAt(1); return new THREE.Vector3(e.x * Math.max(0, 1 - (u - 1) * 8), 0.02, e.z - (u - 1) * 54); }
  const p = CURVE.getPointAt(Math.max(0, u));
  p.y = groundY(p.x, p.z);
  return p;
};
