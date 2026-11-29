// Ashabul Kahfi cast, drawn as 2.5D cards in the ep01 ink style. The young men (al-fityah) are never shown with a
// face anywhere in the series (user decision 2026-11-29): they are seen from behind while they walk, from behind while
// they sit in du'a, or lying asleep with their backs to the lens. Their number is never readable on screen (QS 18:22
// leaves it to Allah's knowledge; the series reaches it only in part 5).
// Clothing is neutral and period-vague on purpose: plain wool robes, a mantle and head cloths, no Roman or other dated
// details. Shrubs for the years outside the cave are cards too (the faceted 3D leaf clusters read as dice).
import { Pen, INK, headBlob, blobPts, mix } from "../ep01/toon";

type P2 = [number, number];
export type Wool = { robe: string; cloth: string; sash: string; skin: string; mantle: string };
export const WOOLS: Wool[] = [
  { robe: "#a08a6c", cloth: "#cbbd9f", sash: "#5d4b3c", skin: "#c99067", mantle: "#6e5844" },
  { robe: "#8d7b62", cloth: "#b5a47f", sash: "#3f3328", skin: "#b97f5a", mantle: "#55483c" },
  { robe: "#b3a183", cloth: "#d4c6a6", sash: "#6b5440", skin: "#d6a27c", mantle: "#7c6450" },
  { robe: "#7d6a55", cloth: "#bfae8c", sash: "#2f2620", skin: "#c99067", mantle: "#4c4038" },
  { robe: "#968266", cloth: "#a8977a", sash: "#4a3c30", skin: "#b97f5a", mantle: "#665241" },
];
const TWO = Math.PI * 2;
const OL = 11;
const hsh = (i: number) => { const v = Math.sin(i * 127.1 + 31.7) * 43758.5453; return v - Math.floor(v); };

/** a closed outline through control points, smoothed (Catmull-Rom), so cloth never reads as a polygon */
const smoothPts = (pts: P2[], n = 6): P2[] => {
  const out: P2[] = [], N = pts.length;
  for (let i = 0; i < N; i++) {
    const p0 = pts[(i - 1 + N) % N], p1 = pts[i], p2 = pts[(i + 1) % N], p3 = pts[(i + 2) % N];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  return out;
};
const fold = (p: Pen, pts: P2[], col: string, w = 5) => p.stroke(pts, w, col);
const shadeOf = (c: string, k = 0.72) => mix(c, "#1a1020", 1 - k);

/** a young man seen from behind, walking: head cloth with its tail, wool mantle over a long robe, sleeves swinging,
 *  sandals under the hem; some carry a staff or a bundle. Card 600 x 1000, soles at y = 975.
 *  `light` = +1 when the sun is on the card's right, -1 on its left (sets the painted shading side). */
export const drawBack = (w: Wool, seed: number, phase: number, walk = 1, light: -1 | 1 = 1) => (p: Pen) => {
  p.ol = OL;
  const sole = 975, cx = 300 + 6 * (hsh(seed) - 0.5), sw = Math.sin(TWO * phase) * walk, bob = 7 * walk * Math.abs(Math.cos(TWO * phase));
  const tall = 0.96 + 0.08 * hsh(seed + 3), top = sole - 790 * tall + bob;
  const la = light > 0 ? 0 : Math.PI;   // canvas angle the light comes from
  const shY = top + 205, hemY = sole - 46 + bob * 0.4, shW = 84 + 8 * hsh(seed + 5), hemW = 102 + 10 * hsh(seed + 6);
  const staff = hsh(seed + 9) < 0.45, bundle = !staff && hsh(seed + 11) < 0.6;
  // staff behind the near arm (drawn first so the sleeve overlaps it)
  if (staff) {
    const hx = cx + light * (shW + 34) + 18 * sw * light, hy = shY + 240;
    p.line([[hx + 8 * sw, top + 120], [hx - 10 * sw, sole - 4]], "#6b4a2e", 14);
  }
  // sandals and ankles under the hem, lifting with the stride
  for (const [side, ph] of [[-1, 0], [1, 0.5]] as const) {
    const up = Math.max(0, Math.sin(TWO * (phase + ph))) * 26 * walk, fx = cx + side * 30 + 10 * sw * side;
    p.poly([[fx - 13, hemY - 6], [fx + 13, hemY - 6], [fx + 12, sole - 14 - up], [fx - 12, sole - 14 - up]], w.skin, OL);
    p.ell(fx, sole - 10 - up, 27, 11, "#4a3424", OL);
  }
  // the robe: shoulders to hem, the hem swinging with the stride
  const sx = 9 * sw;
  const robe = smoothPts([[cx - shW, shY + 30], [cx - shW - 6, shY + 200], [cx - hemW + sx, hemY - 30], [cx - hemW + 4 + sx, hemY],
    [cx + sx * 0.3, hemY + 8], [cx + hemW + 4 + sx, hemY], [cx + hemW + sx, hemY - 30], [cx + shW + 6, shY + 200], [cx + shW, shY + 30], [cx, shY - 6]], 5);
  p.gradFill(robe, w.robe, shadeOf(w.robe), la); p.poly(robe, null);
  // sleeves, swinging opposite to the legs, hands at the cuffs
  for (const side of [-1, 1] as const) {
    if (staff && side === light) {   // the staff hand: forearm forward, fist round the staff
      const hx = cx + side * (shW + 34) + 18 * sw * side, hy = shY + 240;
      p.band([[cx + side * (shW - 14), shY + 34], [cx + side * (shW + 30), shY + 150], [hx, hy]], w.robe, 50, OL * 0.8, "round");
      p.ell(hx, hy + 8, 21, 25, w.skin, OL);
      continue;
    }
    const s = -sw * side, h: P2 = [cx + side * (shW + 26) + 26 * s, shY + 300 + 8 * Math.abs(s)];
    p.band([[cx + side * (shW - 14), shY + 34], [cx + side * (shW + 22) + 10 * s, shY + 170], h], w.robe, 50, OL * 0.8, "round");
    p.ell(h[0], h[1] + 26, 19, 24, w.skin, OL);
  }
  // the mantle over the shoulders and back, two long folds
  const mHem = shY + 470 + 20 * hsh(seed + 2), mW = shW + 16;
  const mantle = smoothPts([[cx - shW + 4, shY + 6], [cx - mW, shY + 120], [cx - mW - 8 + sx * 0.5, mHem - 10], [cx - mW * 0.3 + sx * 0.6, mHem + 14],
    [cx + mW * 0.35 + sx * 0.6, mHem + 6], [cx + mW + 6 + sx * 0.5, mHem - 16], [cx + mW, shY + 120], [cx + shW - 4, shY + 6], [cx, shY - 14]], 5);
  p.gradFill(mantle, w.mantle, shadeOf(w.mantle, 0.66), la); p.poly(mantle, null);
  const dk = shadeOf(w.mantle, 0.55);
  fold(p, [[cx - 34, shY + 140], [cx - 40 + sx * 0.3, mHem - 30]], dk);
  fold(p, [[cx + 30, shY + 180], [cx + 38 + sx * 0.3, mHem - 20]], dk);
  // a cloth bundle tied across the back
  if (bundle) {
    p.band([[cx - shW + 10, shY + 20], [cx + shW - 30, shY + 230]], w.sash, 16, OL * 0.7);
    const b = smoothPts([[cx - 70, shY + 190], [cx - 10, shY + 160], [cx + 66, shY + 196], [cx + 58, shY + 300], [cx - 4, shY + 318], [cx - 74, shY + 286]], 5);
    p.gradFill(b, w.sash, shadeOf(w.sash, 0.7), la); p.poly(b, null);
    fold(p, [[cx - 6, shY + 168], [cx + 4, shY + 312]], shadeOf(w.sash, 0.6), 4);
  }
  // the head cloth from behind: a dome over the head and a tail down to the shoulder blades
  const H = headBlob(seed, 92, 0), hc = top + 96;
  const tail = smoothPts([[cx - H.a * 0.88, hc + 10], [cx - H.a - 6, hc + 120], [cx - shW + 30, shY + 120], [cx - 16, shY + 150], [cx + 20, shY + 146],
    [cx + shW - 28, shY + 116], [cx + H.a + 6, hc + 120], [cx + H.a * 0.88, hc + 10]], 5);
  p.gradFill(tail, w.cloth, shadeOf(w.cloth, 0.7), la); p.poly(tail, null);
  const head = blobPts(cx, hc, H);
  p.gradFill(head, w.cloth, shadeOf(w.cloth, 0.74), la); p.poly(head, null);
  p.band([[cx - H.a * 0.98, hc + 18], [cx, hc + 30], [cx + H.a * 0.98, hc + 18]], w.sash, 14, OL * 0.6, "round");   // the cord
  fold(p, [[cx - 8, hc + 60], [cx - 14, shY + 120]], shadeOf(w.cloth, 0.6), 4);
};

/** a young man seated on the cave floor, seen from behind, hands raised in du'a (QS 18:10): head cloth, mantle pooled
 *  on the floor, elbows out, palms just showing beside the head. Card 600 x 1000, floor at y = 975. */
export const drawSeated = (w: Wool, seed: number, lean = 0, light: -1 | 1 = 1) => (p: Pen) => {
  p.ol = OL;
  const sole = 975, cx = 300, la = light > 0 ? 0 : Math.PI;
  p.rot = lean ? [lean, cx, sole] : null;
  const shY = sole - 380 - 20 * hsh(seed), shW = 96 + 8 * hsh(seed + 1), baseW = 175 + 14 * hsh(seed + 2);
  // arms raised in front of the chest: from behind only the elbows show, out at the sides (palms beside the head
  // read as ears); the body is drawn over the rest of the sleeves
  for (const side of [-1, 1] as const) {
    const el: P2 = [cx + side * (shW + 46), shY + 150], hand: P2 = [cx + side * (shW - 50), shY + 40];
    p.band([[cx + side * (shW - 20), shY + 40], el, hand], w.robe, 50, OL * 0.8, "round");
  }
  // the robe pooled on the floor, the back slightly bowed
  const body = smoothPts([[cx - shW, shY + 20], [cx - shW - 30, shY + 190], [cx - baseW, sole - 40], [cx - baseW + 30, sole],
    [cx + baseW - 30, sole], [cx + baseW, sole - 40], [cx + shW + 30, shY + 190], [cx + shW, shY + 20], [cx, shY - 10]], 5);
  p.gradFill(body, w.mantle, shadeOf(w.mantle, 0.62), la); p.poly(body, null);
  const dk = shadeOf(w.mantle, 0.5);
  fold(p, [[cx - 40, shY + 120], [cx - 70, sole - 20]], dk); fold(p, [[cx + 34, shY + 150], [cx + 60, sole - 24]], dk);
  // the head, a little bowed, under its cloth
  const H = headBlob(seed, 88, 0), hc = shY - 58;
  const tail = smoothPts([[cx - H.a * 0.9, hc + 8], [cx - H.a - 6, hc + 110], [cx - shW + 24, shY + 110], [cx, shY + 138],
    [cx + shW - 24, shY + 110], [cx + H.a + 6, hc + 110], [cx + H.a * 0.9, hc + 8]], 5);
  p.gradFill(tail, w.cloth, shadeOf(w.cloth, 0.66), la); p.poly(tail, null);
  const head = blobPts(cx, hc, H);
  p.gradFill(head, w.cloth, shadeOf(w.cloth, 0.7), la); p.poly(head, null);
  p.band([[cx - H.a * 0.98, hc + 16], [cx, hc + 28], [cx + H.a * 0.98, hc + 16]], w.sash, 13, OL * 0.6, "round");
  p.rot = null;
};

export const LYING_W = 1400, LYING_H = 520, LYING_FLOOR = 500;
/** a young man asleep on his side, his back to the lens, covered by his mantle (QS 18:11, 18:18). The head end is at
 *  the left unless `flip`. Card 1400 x 520, floor at y = 500. */
export const drawLying = (w: Wool, seed: number, flip = false, light: -1 | 1 = 1) => (p: Pen) => {
  p.ol = OL;
  const F = LYING_FLOOR, X = (x: number) => (flip ? LYING_W - x : x), la = light > 0 ? 0 : Math.PI, j = 18 * (hsh(seed) - 0.5);
  const pts = (a: P2[]) => a.map(([x, y]) => [X(x), y] as P2);
  // feet in sandals at the far end, under the hem
  p.ell(X(1218), F - 44, 22, 40, w.skin, OL); p.ell(X(1236), F - 34, 16, 36, "#4a3424", OL);
  // the robe under the mantle (legs), then the mantle from the shoulder to the shins
  const legs = smoothPts(pts([[700, F - 150], [960, F - 120 + j], [1200, F - 92], [1222, F - 12], [960, F - 4], [700, F - 6]]), 5);
  p.gradFill(legs, w.robe, shadeOf(w.robe), la); p.poly(legs, null);
  const mantle = smoothPts(pts([[250, F - 210], [340, F - 280], [520, F - 250 + j], [700, F - 300], [880, F - 220], [1060, F - 150 + j], [1120, F - 70],
    [1080, F - 2], [600, F + 2], [260, F - 4], [222, F - 90]]), 5);
  p.gradFill(mantle, w.mantle, shadeOf(w.mantle, 0.62), la); p.poly(mantle, null);
  const dk = shadeOf(w.mantle, 0.5);
  fold(p, pts([[420, F - 240], [470, F - 30]]), dk); fold(p, pts([[700, F - 280], [740, F - 40]]), dk); fold(p, pts([[930, F - 190], [960, F - 30]]), dk);
  // the head, resting on the floor under the mantle pulled up as a hood (a light head cloth sticking out read as a horn)
  const hx = X(185), hy = F - 112;
  const hood = smoothPts(pts([[96, F - 120], [130, F - 200], [210, F - 226], [300, F - 236], [360, F - 214], [330, F - 120], [280, F - 40], [150, F - 22], [100, F - 60]]), 5);
  p.gradFill(hood, w.mantle, shadeOf(w.mantle, 0.6), la); p.poly(hood, null);
  fold(p, pts([[150, F - 170], [250, F - 60]]), shadeOf(w.mantle, 0.5));
  p.ell(hx, hy + 8, 40, 30, shadeOf(w.cloth, 0.55), OL);   // the head cloth just showing inside the hood
};

/** a desert shrub that grows over the years round the cave mouth: small leaves on thin stems, greener in the wet
 *  season and dry ochre in the dry one. Drawn on the 600 x 1000 body card, root at y = 975. */
export const drawShrub = (seed: number, dry: number) => (p: Pen) => {
  p.ol = 7;
  const root: P2 = [300, 975], n = 7 + Math.floor(5 * hsh(seed));
  const green = mix("#5f7d3a", "#b08f4e", dry), green2 = mix("#7c9a48", "#c9a862", dry), dark = mix("#3f5628", "#7a6034", dry);
  const tips: P2[] = [];
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i / (n - 1) - 0.5) * 2.2 + 0.25 * (hsh(seed + i) - 0.5), L = 260 + 230 * hsh(seed * 3 + i);
    const tip: P2 = [root[0] + Math.cos(a) * L, root[1] + Math.sin(a) * L * 0.9], mid: P2 = [root[0] + Math.cos(a) * L * 0.5 + 30 * (hsh(i + seed) - 0.5), root[1] + Math.sin(a) * L * 0.5];
    p.line([root, mid, tip], mix("#6b5236", "#8a6a44", dry), 7);
    tips.push(tip, mid);
  }
  tips.forEach(([x, y], i) => {
    const k = i % 2 ? 0.7 : 1;
    for (let j = 0; j < 5; j++) {
      const a = TWO * hsh(seed + i * 7 + j), r = 34 * k * (0.6 + hsh(i * 3 + j));
      p.ell(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, 30 * k, 17 * k, j % 2 ? green : green2, 7, 0, 360, (a * 180) / Math.PI);
    }
    p.ell(x, y, 22 * k, 14 * k, dark, 6);
  });
};
export { INK };

export const DOG_W = 900, DOG_H = 420, DOG_FLOOR = 400;
/** their dog at the threshold of the cave, forelegs stretched out (QS 18:18: "wa kalbuhum basithun dhira'ayhi
 *  bil-wasid"), asleep, in profile. No name is given: Qithmir is not in the Qur'an or any sahih hadith. Plain sandy
 *  desert dog, nothing more invented. Card 900 x 420, floor at y = 400; head to the right unless `flip`. */
export const drawDog = (flip = false, light: -1 | 1 = 1) => (p: Pen) => {
  p.ol = OL;
  const X = (x: number) => (flip ? DOG_W - x : x), pts = (a: P2[]) => a.map(([x, y]) => [X(x), y] as P2);
  const la = (light > 0) !== flip ? 0 : Math.PI, base = "#c9a46c", dark = shadeOf(base, 0.62), deep = shadeOf(base, 0.48);
  // the far foreleg, a little behind the near one
  p.band(pts([[575, 352], [700, 378], [792, 392]]), dark, 30, OL * 0.8, "round");
  p.ell(X(796), 392, 26, 11, dark, OL);
  // the tail curled along the ground behind the hindquarters
  p.line(pts([[112, 330], [62, 362], [92, 392], [170, 398]]), base, 20);
  // body: hindquarters, back, shoulder, neck and head resting low, muzzle forward
  // a long muzzle and a drooping ear (a short muzzle with an upright ear read as a cat)
  const body = smoothPts(pts([[112, 290], [170, 222], [330, 228], [500, 214], [588, 186], [636, 130], [716, 116], [790, 150], [866, 180],
    [880, 200], [836, 226], [702, 250], [632, 322], [602, 362], [420, 376], [222, 390], [100, 360]]), 5);
  p.gradFill(body, base, dark, la); p.poly(body, null);
  // folded hind leg and its paw
  const thigh = smoothPts(pts([[140, 290], [232, 248], [314, 300], [302, 374], [200, 388], [134, 350]]), 5);
  p.gradFill(thigh, base, dark, la); p.poly(thigh, null);
  p.ell(X(306), 392, 40, 13, base, OL);
  // the near foreleg stretched out along the ground, paw at the end
  p.band(pts([[590, 340], [720, 372], [826, 386]]), base, 34, OL * 0.8, "round");
  p.ell(X(832), 388, 28, 12, base, OL);
  // ear, closed eye, nose
  const ear = smoothPts(pts([[650, 136], [700, 118], [716, 150], [690, 210], [664, 204]]), 4);
  p.gradFill(ear, dark, deep, la); p.poly(ear, null);
  p.stroke(pts([[738, 156], [755, 163], [772, 156]]), 7, deep);
  p.dot(X(872), 190, 12, INK);
};
