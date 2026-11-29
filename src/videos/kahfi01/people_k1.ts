// Ashabul Kahfi cast, drawn as 2.5D cards. The young men (al-fityah) are never shown from the front in part 1: they
// are seen from behind while they walk, or as dark seated shapes against the cave mouth. Their number is never
// readable on screen (QS 18:22 leaves it to Allah's knowledge; the series reaches it only in part 5).
// Clothing is neutral and period-vague on purpose: plain wool robes and head cloths, no Roman or other dated details.
import { Pen, INK, headBlob, blobPts, mix } from "../ep01/toon";

type P2 = [number, number];
export type Wool = { robe: string; cloth: string; sash: string; skin: string };
export const WOOLS: Wool[] = [
  { robe: "#8a7357", cloth: "#d8ccb4", sash: "#5d4b3c", skin: "#c99067" },
  { robe: "#6d5a45", cloth: "#b9a88a", sash: "#3f3328", skin: "#b97f5a" },
  { robe: "#9b8a6e", cloth: "#e2d8c4", sash: "#6b5440", skin: "#d6a27c" },
  { robe: "#5d4b3c", cloth: "#c9b89a", sash: "#2f2620", skin: "#c99067" },
  { robe: "#7a6a55", cloth: "#8e7c62", sash: "#4a3c30", skin: "#b97f5a" },
];
const TWO = Math.PI * 2;

/** a young man seen from behind as a dusk silhouette: one dark shape (robe, sleeves, head cloth with its tail) with a
 *  warm rim on the sun side. No face, no clothing detail to invent. Card 600 x 1000, soles at y = 975. */
export const drawBack = (w: Wool, seed: number, phase: number, walk = 1, rimSide: -1 | 1 = 1) => (p: Pen) => {
  const sole = 975, cx = 300, sw = Math.sin(TWO * phase) * walk, bob = 6 * walk * Math.cos(2 * TWO * phase);
  const dark = mix(w.robe, "#120c12", 0.78), rim = "#f0a860";
  const H = headBlob(seed, 96, 0), hc = 318 + bob, neck = hc + H.b * 0.8;
  const shY = neck + 30, hemY = sole - 40 + bob * 0.3;
  const shape: P2[][] = [];
  // feet
  for (const [side, ph] of [[-1, 0], [1, 0.5]] as const) {
    const up = Math.max(0, Math.sin(TWO * (phase + ph))) * 22 * walk, fx = cx + side * 24;
    p.stroke([[fx, hemY - 10], [fx, sole - 10 - up]], 18, dark);
    p.ell(fx, sole - 9 - up, 23, 11, dark, 0);
  }
  // robe with rounded shoulders, hem swinging with the stride
  const hw0 = 76, hw1 = 98, sx = 7 * sw, robe: P2[] = [];
  for (let i = 0; i <= 10; i++) { const a = Math.PI * (1 - i / 10); robe.push([cx + Math.cos(a) * hw0, shY + 26 - Math.sin(a) * 34]); }
  robe.push([cx + hw1 + sx, hemY], [cx - hw1 + sx, hemY]);
  shape.push(robe);
  // sleeves swinging opposite to the legs
  for (const side of [-1, 1]) {
    const h: P2 = [cx + side * (hw0 + 22) - 20 * sw * side, shY + 250];
    p.band([[cx + side * (hw0 - 8), shY + 20], [cx + side * (hw0 + 16), shY + 140], h], dark, 42, 0, "round");
    p.dot(h[0], h[1] + 16, 15, dark);
  }
  // head cloth: the head, and its tail falling over the nape and the back
  // a hood-like drape from the head out over the shoulders, so the head never reads as a ball on a stick
  const tail: P2[] = [[cx - H.a * 0.86, hc + H.b * 0.1], [cx + H.a * 0.86, hc + H.b * 0.1], [cx + hw0 + 6, shY + 44], [cx + 40 + 4 * sw, shY + 150], [cx - 36 + 4 * sw, shY + 150], [cx - hw0 - 6, shY + 44]];
  shape.push(tail, blobPts(cx, hc, H));
  // the warm rim: the whole shape in the rim colour, then the dark shape again, shifted away from the sun
  const r = rimSide, mv = (sh: P2[], dx: number, dy: number) => sh.map(([x, y]) => [x + dx, y + dy] as P2);
  for (const sh of shape) p.poly(sh, rim, 0);
  for (const sh of shape) p.poly(mv(sh, -r * 9, 3), dark, 0);
};

/** a seated young man seen from behind against the bright cave mouth: one dark shape, shoulders bowed in du'a */
export const drawSeated = (seed: number, lean = 0) => (p: Pen) => {
  const col = "#160f14", sole = 975, cx = 300;
  const H = headBlob(seed, 88, 0);
  const body: P2[] = [];
  for (let i = 0; i <= 28; i++) {
    const a = Math.PI * (i / 28), shoulder = Math.exp(-(((a - Math.PI / 2) / 0.95) ** 2));
    body.push([cx + Math.cos(a) * (165 - 18 * shoulder + 8 * Math.sin(a * 5 + seed)), sole - Math.sin(a) * (250 + 60 * shoulder)]);
  }
  p.rot = lean ? [lean, cx, sole] : null;
  p.poly(body, col, 0);
  const hc = sole - 330 - H.b * 0.55;
  p.poly([[cx - H.a * 0.85, hc + 6], [cx + H.a * 0.85, hc + 6], [cx + 120, sole - 268], [cx - 116, sole - 272]], col, 0);   // head cloth over the shoulders
  p.poly(blobPts(cx, hc, H), col, 0);
  p.rot = null;
};
