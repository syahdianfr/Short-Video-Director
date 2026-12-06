// 1187: Hattin dan Yerusalem -- a 60 s vertical papercraft film (references/motion.md section 11: film wiring).
//
// PAPER SPEC
// BRIEF    the Crusades as won by the Muslims: Jerusalem taken by the Crusaders (1099), Salahuddin al-Ayyubi unites
//          Egypt and Syria, the battle of Hattin (4 July 1187: the Crusader army cut off from water on dry hills, brush
//          fires, defeated), Jerusalem returned without a massacre (2 October 1187), the last big stronghold Acre falls
//          (1291). Late summer in the Levant, dry and hot, hopeful at the end. Must-nots: gore, blood, mockery of either
//          faith, any real-world logo. No references given: the spec is the target.
// SUBJECT  one printed page of the Holy Land holding three pop-ups: the walled city (Dome of the Rock), the Ayyubid camp,
//          the Horns of Hattin with the lake behind. The twist: the banners are the story -- red-cross banners fold
//          flat and yellow Ayyubid banners rise in their place.
// STOCK    warm cream cardstock, quiet fibre; kraft backs.
// PALETTE  ground #d8c69c / #cdb586 / #e3d4ae (pale sun-bleached sand), limestone #e8d4a8 + shade #c7a879, lead family
//          terracotta-ochre #c4834a / #b5653a, olive #7f8a50, cypress #4f6a45, gold #d9a53a, tile blue #3b6c96 + teal
//          #3f8a86, Crusader white #f0e8d6 + red #b8352b + steel #8b9096, Ayyubid yellow #e2b23c + green #3e6e4f, ink
//          #3a2414, shadow leak #9a5c2a, haze #e2cfa2, lake #5f9c98 / #3f7c80, straw #d6b468, burnt #8b7a66.
// LIGHT    warm day key #ffdcb0 from the left (-0.8, 0.95, 0.55), fill 0.8 frontal; amber shadows; the last shots blend
//          to a golden key (the return of the city).
// LENS     fov 26, pitch 42-55 per shot, sharp band ~0.3, max blur 18 @1080, big blurred olives and rocks at the bottom.
// FORMAT   1440x2560 (9:16, "2K" vertical), 24 fps, 60 s, Reels / Shorts / TikTok; captions burned in later inside the
//          all-platform safe box (formats.md section 5).
// GROUND   sun-bleached sand washes, torn pale-stone road to the city gate, olive-grove soil patches, the paved temple
//          platform inside the walls, golden dry fields and burnt patches at Hattin, the lake of Tiberias beside it.
// LAYOUT   Jerusalem at (0, -40), the road running down to the bottom edge; the camp at (-52, 12) by palms and a well;
//          Hattin at (52, 10): the Horns (two nested hill stacks) behind, the Crusader knot in the middle, the Ayyubid
//          ring round it, the lake at the right. ~22 kinds of piece.
// MOTION   each place rises on its own cue, nearest first, staggered ~0.03 s per unit; banners fold and rise as the
//          story beat; knights fold flat at the defeat. One committed camera move per shot, cuts on the bars (2.75 s).
// LIFE     drifting dust motes, doves crossing above the roofs, smoke from camp fires and the Hattin brush fires, cloud
//          shadows.
// TYPES    crosses (olive, cypress, palm), folded volumes (houses, towers, octagonal shrine, conical tents), layered
//          flats (city walls, the Horns), drawn cards (soldiers, riders, banners, jars), printed regions (road, lake).
// SOUND    paper flaps on every rise + a felt-piano score in D hijaz, music leads (capture.py --audio).
// BANNED   look.md section 12; no gore, no black smoke, no saturated green, no sky.
// QA       a still per shot (time=), the overview, then the 24 fps MP4 at 1440x2560.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { prismFold, layeredCard, makeCard } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { polarCameraPos, checkContinuity, smootherstep } from 'papercraft/lib/paper-motion.js';
import { renderScoreOffline } from 'papercraft/lib/paper-music.js';
import { createHarness, MOODS } from './harness.js';

// ---- 1. palette ----------------------------------------------------------------------------------------------------
const C = {
  ground: '#d3cbb1', wash: '#c6bc9c', washWarm: '#ddd4bb', road: '#efe2c2', soil: '#c9a878', plaza: '#ebdcb8',
  stone: '#e8d4a8', stoneB: '#dcc392', stoneShade: '#c7a879', terra: '#c4834a', terraB: '#b5653a', roofTop: '#e2cfa4',
  olive: '#7f8a50', oliveB: '#97a060', cypress: '#4f6a45', palm: '#6f8a4a', trunk: '#6e4a2e', gold: '#d9a53a',
  tile: '#3b6c96', teal: '#3f8a86', white: '#f0e8d6', red: '#b8352b', steel: '#8b9096', mail: '#9a9a92',
  yellow: '#e2b23c', green: '#3e6e4f', greenB: '#56805e', sandRobe: '#d8bd8a', skin: '#e3bf96', beard: '#4a3020',
  ink: '#3a2414', straw: '#d6b468', strawB: '#c19c55', burnt: '#8b7a66', lake: '#5f9c98', lakeDeep: '#3f7c80',
  rock: '#b49a78', horse: '#9a6a44', horseW: '#ece2cc', tent: '#efe3c6', cream: '#f4ead2',
};

// ---- 2. places, shots, harness ---------------------------------------------------------------------------------------
const J = [0, -40], CAMP = [-52, 12], HAT = [52, 10];
const BAR = 2.75;                                       // the score's bar (87.27 bpm): every cut lands on a bar
const CUTS = [4 * BAR, 8 * BAR, 14 * BAR, 19 * BAR];    // 11, 22, 38.5, 52.25
const DURATION = 60;
const ss = (a, b, x) => smootherstep(a, b, x);
// one evaluator per shot: t -> { tgt, azim, pitchDeg, dist }; eased inside the shot (holds of <= 2-3 s)
const SHOTS = [
  { t0: 0, t1: CUTS[0], at: (u) => ({ tgt: [J[0] - 1, 3.5, J[1] + 2 - 3 * u], azim: -0.32 + 0.2 * u, pitchDeg: 52 - 7 * u, dist: 104 - 22 * u }) },
  { t0: CUTS[0], t1: CUTS[1], at: (u) => ({ tgt: [CAMP[0] - 4 + 8 * u, 2.6, CAMP[1] + 0.5], azim: 0.28 - 0.24 * u, pitchDeg: 46 - 3 * u, dist: 66 - 9 * u }) },
  { t0: CUTS[1], t1: CUTS[2], at: (u) => ({ tgt: [HAT[0] + 1, 2.4, HAT[1] + 1 - 1.5 * u], azim: -0.3 + 0.5 * u, pitchDeg: 52 - 9 * u, dist: 80 - 26 * u }) },
  { t0: CUTS[2], t1: CUTS[3], at: (u) => ({ tgt: [J[0] + 1.5, 3.5, J[1] + 6 - 4 * u], azim: 0.2 - 0.26 * u, pitchDeg: 45 + 2 * u, dist: 70 - 8 * u }) },
  { t0: CUTS[3], t1: DURATION, at: (u) => ({ tgt: [J[0], 4 - u, J[1] + 2 - 4 * u], azim: -0.06 - 0.18 * u, pitchDeg: 47 + 7 * u, dist: 62 + 44 * u }) },
];
const shotAt = (t) => SHOTS.find((s) => t < s.t1) || SHOTS[SHOTS.length - 1];
const cam = (t) => {
  const s = shotAt(t), u = ss(0, 1, (t - s.t0) / (s.t1 - s.t0)), c = s.at(u);
  return { ...c, yaw: c.azim, pos: polarCameraPos({ target: c.tgt, azim: c.azim, pitchDeg: c.pitchDeg, dist: c.dist, time: t, drift: 0.08 }) };
};
// the camera each place is seen from (cards and crosses face it, as autoYaw faces the overview camera)
const viewFrom = (shot) => { const c = SHOTS[shot].at(0.5); return polarCameraPos({ target: c.tgt, azim: c.azim, pitchDeg: c.pitchDeg, dist: c.dist, time: 0, drift: 0 }); };
const VIEW = { J: viewFrom(3), CAMP: viewFrom(1), HAT: viewFrom(2) };

const moods = { ...MOODS, golden: { ...MOODS.golden, leak: '#8c4e28', post: { ...MOODS.golden.post, haze: '#e8c48c' } } };
const H = createHarness({ ground: C.ground, autoOpen: false, roam: true, crossTurn: 40, moods,
  bounds: { x0: -96, x1: 96, z0: -84, z1: 46 }, view: { pitch: 46, dist: 80, target: [J[0], 3, J[1]] }, subject: J,
  light: { leak: '#9a5c2a' }, lens: { aoTint: '#5a3214', shadowTint: '#3a200c', haze: '#dcd2b8', hazeStart: 60, hazeEnd: 150, greenDesat: 0.2, taps: 32 } });
const { THREE } = H;
const D = P2.draw2;
let rnd = P2.rng(1187);
const between = (a, b) => a + rnd() * (b - a);
const faceYaw = (from, x, z, jit = 0.22) => Math.atan2(from[0] - x, from[2] - z) + (rnd() - 0.5) * 2 * jit;
const crossYaw = (from, x, z) => Math.atan2(from[0] - x, from[2] - z) + (rnd() < 0.5 ? -1 : 1) * (0.62 + rnd() * 0.15);

// every popup of a place, so it rises on its own cue; story pieces kept by name
const AREA = { J: [], CAMP: [], HAT: [] };
const STORY = { knotBanners: [], crossBanners: [], ayyBanners: [], domeCross: null, crescent: null, gateArmy: [], knights: [], knightBanners: [], hidden: [] };
let CUR = 'J';
const put = (pts, paint, o) => { const h = H.popup(pts, paint, o); h.child = !!o.parent; AREA[CUR].push(h); return h; };
const node = (n, height, o) => put(null, null, { node: n, height, ...o });

// ---- 3. prints --------------------------------------------------------------------------------------------------------
const archPts = (x, y, w, h, n = 10) => { const r = w / 2, p = [[x - r, y], [x + r, y]]; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; p.push([x + Math.cos(a) * r, y + h - r + Math.sin(a) * r]); } return p; };
const polyFill = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
// limestone wall of a house or a tower: blocks, a base band, arched windows with a dark pane and a pale sill, a door
const stoneWall = (col, { win = 1, door = false, tall = false, vents = false } = {}) => (P) => {
  const { box } = P;
  P.gradient(P2.shade(col, 0.08), P2.shade(col, -0.1), 0.7); P.felt(0.45);
  P.marks('brick', { color: P2.shade(col, -0.32), alpha: 0.32, size: 0.06 });
  P.layer((g) => g.fillRect(box.x0 - 1, box.y0 - 0.1, box.w + 2, box.h * 0.1 + 0.1), P2.shade(col, -0.14));
  const n = Math.max(1, Math.round(win * box.w / 2.2)), ww = Math.min(0.62, box.w / (n * 2.4)), wh = ww * 1.9;
  const rows = tall ? [0.42, 0.72] : [box.h > 3.4 ? 0.55 : 0.5];
  if (win > 0) P.layer((g) => { for (const ry of rows) for (let i = 0; i < n; i++) { const x = box.x0 + box.w * (i + 0.5) / n; if (door && n > 1 && Math.abs(x - (box.x0 + box.x1) / 2) < ww * 1.2 && ry < 0.6) continue; polyFill(g, archPts(x, box.y0 + box.h * ry, ww, wh)); } }, '#4b2f1e', { lip: 0.8 });
  if (win > 0) P.layer((g) => { for (const ry of rows) for (let i = 0; i < n; i++) { const x = box.x0 + box.w * (i + 0.5) / n; if (door && n > 1 && Math.abs(x - (box.x0 + box.x1) / 2) < ww * 1.2 && ry < 0.6) continue; g.fillRect(x - ww * 0.7, box.y0 + box.h * ry - 0.1, ww * 1.4, 0.12); } }, P2.shade(col, 0.18), { shadow: 0.6 });
  if (door) { const dw = Math.min(1.1, box.w * 0.3); P.layer((g) => polyFill(g, archPts((box.x0 + box.x1) / 2, box.y0, dw, dw * 1.7)), '#7a4426'); P.marks('stripe', { color: '#5a3018', alpha: 0.35, size: 0.035, angle: 0, region: { x0: (box.x0 + box.x1) / 2 - dw / 2, x1: (box.x0 + box.x1) / 2 + dw / 2, y0: box.y0, y1: box.y0 + dw * 1.4 } }); }
  if (vents) P.layer((g) => { for (let i = 0; i < 3; i++) g.fillRect(box.x0 + box.w * (0.25 + i * 0.25) - 0.08, box.y1 - 0.9, 0.16, 0.5); }, '#4b2f1e', { lip: 0.6 });
  P.innerShade(P2.shade(col, -0.55), { alpha: 0.28, blurPx: 8 });
};
const roofPrint = (col) => (P) => { P.gradient(P2.shade(col, 0.1), P2.shade(col, -0.06), 0.4); P.felt(0.4); P.marks('dot', { color: P2.shade(col, -0.3), alpha: 0.35, size: 0.05, density: 0.5 }); P.layer((g) => { const { box } = P; g.lineWidth = 0.22; g.strokeStyle = P2.shade(col, -0.18); g.strokeRect(box.x0 + 0.15, box.y0 + 0.15, box.w - 0.3, box.h - 0.3); }, P2.shade(col, -0.18), { lip: 0.6 }); };
// the gold dome: leaf scales in two golds, a ribbed band at the drum
const domePrint = (P) => { const { box } = P; P.gradient('#e9bd52', '#b9842a', 0.9); P.felt(0.35);
  P.marks('scale', { color: P2.shade(C.gold, -0.2), alpha: 0.45, size: 0.09, light: 'rgba(255,236,190,0.6)' });
  P.layer((g) => g.fillRect(box.x0 - 1, box.y0 - 0.1, box.w + 2, box.h * 0.12), '#9c6a22');
  P.innerShade('#6a4214', { alpha: 0.35, blurPx: 10 }); };
// the octagon's walls: cream marble below, blue-teal tiles above with arched windows, a yellow inscription band
const shrineWall = (P) => { const { box } = P;
  P.gradient('#efe2c6', '#d9c7a2', 0.6); P.felt(0.35);
  P.layer((g) => g.fillRect(box.x0 - 1, box.y0 + box.h * 0.42, box.w + 2, box.h * 0.5), C.tile);
  P.marks('scale', { color: C.teal, alpha: 0.55, size: 0.11, region: { ...box, y0: box.y0 + box.h * 0.44, y1: box.y0 + box.h * 0.9 }, light: 'rgba(240,236,214,0.55)' });
  P.layer((g) => { for (const fx of [0.3, 0.7]) polyFill(g, archPts(box.x0 + box.w * fx, box.y0 + box.h * 0.52, box.w * 0.16, box.h * 0.3)); }, '#2b3f5a', { lip: 0.8 });
  P.layer((g) => g.fillRect(box.x0 - 1, box.y0 + box.h * 0.88, box.w + 2, box.h * 0.12), C.yellow);
  P.marks('tick', { color: '#3a5a8a', alpha: 0.55, size: 0.05, region: { ...box, y0: box.y0 + box.h * 0.89, y1: box.y1 } });
  P.layer((g) => { for (const fx of [0.3, 0.7]) polyFill(g, archPts(box.x0 + box.w * fx, box.y0 + box.h * 0.06, box.w * 0.18, box.h * 0.3)); }, '#b89a6a', { lip: 0.7 });
  P.innerShade('#5a3a20', { alpha: 0.25, blurPx: 8 }); };
// crown of an olive: grey-green sheet, a branching trunk, fat silver and dark leaves, a few black olives
const olivePrint = (col) => (P) => { const { box, g } = P;
  P.gradient(P2.shade(col, 0.12), P2.shade(col, -0.12), 0.6); P.felt(0.5);
  P.layer((gg) => { const cx = (box.x0 + box.x1) / 2, w = box.w; gg.lineCap = 'round'; for (const [dx, h, lw] of [[0, 0.55, 0.13], [-0.22, 0.5, 0.07], [0.2, 0.48, 0.07], [-0.08, 0.7, 0.05], [0.1, 0.66, 0.05]]) { gg.lineWidth = lw * w; gg.beginPath(); gg.moveTo(cx, box.y0); gg.quadraticCurveTo(cx + dx * w * 0.3, box.y0 + box.h * 0.3, cx + dx * w, box.y0 + box.h * h); gg.stroke(); } }, C.trunk, { lip: 0.6 });
  P.layer((gg) => { for (let i = 0; i < 22; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 0.42, x = (box.x0 + box.x1) / 2 + Math.cos(a) * r * box.w, y = box.y0 + box.h * (0.62 + Math.sin(a) * r * 0.7); P2.fillLeaf(gg, x, y, box.w * 0.15, rnd() * 6.28, 0.32); } }, P2.shade(col, 0.3), { lip: 0.8 });
  P.layer((gg) => { for (let i = 0; i < 10; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 0.4, x = (box.x0 + box.x1) / 2 + Math.cos(a) * r * box.w, y = box.y0 + box.h * (0.6 + Math.sin(a) * r * 0.7); P2.fillLeaf(gg, x, y, box.w * 0.13, rnd() * 6.28, 0.32); } }, P2.shade(col, -0.25), { lip: 0.6 });
  P.layer((gg) => { for (let i = 0; i < 7; i++) { const x = box.x0 + box.w * (0.25 + rnd() * 0.5), y = box.y0 + box.h * (0.5 + rnd() * 0.35); D.ell(gg, x, y, box.w * 0.035, box.w * 0.045); } }, '#3e2c3a', { lip: 0.5 });
  P.innerShade(P2.shade(col, -0.6), { alpha: 0.35, blurPx: 9 }); void g; };
const cypressPrint = (P) => { const { box } = P; P.gradient(P2.shade(C.cypress, 0.14), P2.shade(C.cypress, -0.14), 0.5); P.felt(0.5);
  for (let k = 0; k < 4; k++) P.layer((g) => { const y0 = box.y0 + box.h * (0.12 + k * 0.2), w = box.w * (0.9 - k * 0.15); polyFill(g, [[(box.x0 + box.x1) / 2 - w / 2, y0], [(box.x0 + box.x1) / 2 + w / 2, y0], [(box.x0 + box.x1) / 2, y0 + box.h * 0.32]]); }, P2.shade(C.cypress, 0.06 + k * 0.05), { rim: 0.6, lip: 0.8 });
  P.marks('tick', { color: P2.shade(C.cypress, 0.4), alpha: 0.35, size: 0.06, angle: 0.3 });
  P.innerShade('#1e2a14', { alpha: 0.35, blurPx: 8 }); };
const palmPrint = (P) => { const { box } = P; const cx = (box.x0 + box.x1) / 2;
  P.fill(P2.shade(C.palm, -0.05));
  P.layer((g) => { g.fillRect(cx - box.w * 0.05, box.y0, box.w * 0.1, box.h * 0.72); }, '#8a6440');
  P.marks('hatch', { color: '#5a3e24', alpha: 0.5, size: 0.04, region: { x0: cx - box.w * 0.06, x1: cx + box.w * 0.06, y0: box.y0, y1: box.y0 + box.h * 0.7 } });
  P.layer((g) => { for (let i = 0; i < 9; i++) { const a = Math.PI * (0.05 + 0.9 * i / 8); P2.fillLeaf(g, cx + Math.cos(a) * box.w * 0.24, box.y0 + box.h * 0.72 + Math.sin(a) * box.h * 0.12, box.w * 0.5, a, 0.22); } }, C.palm, { lip: 0.8 });
  P.layer((g) => { for (let i = 0; i < 5; i++) D.ell(g, cx + (i - 2) * box.w * 0.05, box.y0 + box.h * 0.68, box.w * 0.04, box.w * 0.05); }, '#c27a2a', { lip: 0.5 });
  P.innerShade('#22301a', { alpha: 0.3, blurPx: 8 }); };
const rockPrint = (col) => (P) => { const { box } = P; P.gradient(P2.shade(col, 0.16), P2.shade(col, -0.1), 0.5); P.felt(0.5);
  P.layer((g) => polyFill(g, [[box.x0 + box.w * 0.55, box.y1], [box.x1 + 0.1, box.y0 - 0.1], [box.x0 + box.w * 0.4, box.y0 - 0.1]]), P2.shade(col, -0.22), { lip: 0.7 });
  P.marks('dot', { color: P2.shade(col, -0.4), alpha: 0.35, size: 0.04, density: 0.6 });
  P.layer((g) => { for (let i = 0; i < 4; i++) D.ell(g, box.x0 + box.w * (0.2 + rnd() * 0.6), box.y0 + box.h * (0.08 + rnd() * 0.1), box.w * 0.07, box.h * 0.06); }, '#9a9a58', { lip: 0.5 });
  P.innerShade(P2.shade(col, -0.6), { alpha: 0.35, blurPx: 8 }); };
const shrubPrint = (col, flower) => (P) => { const { box } = P; P.gradient(P2.shade(col, 0.1), P2.shade(col, -0.14), 0.5); P.felt(0.5);
  P.layer((g) => { for (let i = 0; i < 9; i++) { const a = Math.PI * (0.1 + 0.8 * rnd()); P2.fillLeaf(g, (box.x0 + box.x1) / 2 + Math.cos(a) * box.w * 0.25, box.y0 + Math.sin(a) * box.h * 0.5, box.w * 0.22, a, 0.3); } }, P2.shade(col, 0.22), { lip: 0.8 });
  P.layer((g) => { for (let i = 0; i < 8; i++) D.ell(g, box.x0 + box.w * (0.15 + rnd() * 0.7), box.y0 + box.h * (0.3 + rnd() * 0.5), box.w * 0.04, box.w * 0.04); }, flower, { lip: 0.5 });
  P.innerShade(P2.shade(col, -0.6), { alpha: 0.3, blurPx: 7 }); };
const hillPrint = (col, accent) => (P) => { const { box } = P; P.gradient(P2.shade(col, 0.08), P2.shade(col, -0.1), 0.3); P.felt(0.5);
  P.layer((g) => { g.beginPath(); g.moveTo(box.x0 - 1, box.y0 + box.h * 0.25); for (let i = 0; i <= 12; i++) g.lineTo(box.x0 + box.w * i / 12, box.y0 + box.h * (0.22 + 0.05 * Math.sin(i * 1.7))); g.lineTo(box.x1 + 1, box.y0 - 1); g.lineTo(box.x0 - 1, box.y0 - 1); g.closePath(); g.fill(); }, P2.shade(col, -0.14), { lip: 0.7 });
  P.marks('tick', { color: P2.shade(col, -0.35), alpha: 0.4, size: 0.035, angle: 0.4, density: 0.5 });
  P.layer((g) => { for (let i = 0; i < 6; i++) D.ell(g, box.x0 + box.w * (0.15 + rnd() * 0.7), box.y0 + box.h * (0.1 + rnd() * 0.3), box.w * 0.03, box.w * 0.022); }, accent, { lip: 0.5 });
  P.innerShade(P2.shade(col, -0.55), { alpha: 0.3, blurPx: 10 }); };
const peak = (w, h, lean = 0.15, twin = false) => { const p = [[w / 2, 0]]; for (let i = 1; i < 32; i++) { const t = i / 32, x = w / 2 - t * w; let y; if (twin) { const a = Math.max(0, 1 - Math.abs((x / (w / 2)) + 0.45) / 0.5), b = Math.max(0, 1 - Math.abs((x / (w / 2)) - 0.42) / 0.5); y = h * Math.max(0.42 * (1 - Math.abs(x / (w / 2)) ** 2), Math.pow(a, 0.8), 0.9 * Math.pow(b, 0.8)); } else { const k = Math.min(1, Math.abs(x / (w / 2) - lean)); y = h * (1 - Math.pow(k, 1.7)); } p.push([x, Math.max(0.05, y * (0.96 + 0.04 * Math.sin(t * 13)))]); } p.push([-w / 2, 0]); return p; };
const mound = (w, h, lobes = 6, depth = 0.16) => P2.shape.mound(rnd, { w, h, lobes, depth });
// far nested hills (3 sails stepped lighter toward the front) with olive dots: they close the top of a tall frame
const farHills = (x, z, from, w, h, col, area) => {
  const layers = [0, 1, 2].map((k) => ({ pts: P2.roughen(peak(w * (1 - k * 0.1), h * (1 - k * 0.22), (k % 2 ? 0.2 : -0.15)), rnd), paint: hillPrint(P2.shade(col, -0.1 + k * 0.08), '#6f7a44'), d: k * 1.4, dx: (k - 1) * w * 0.08 }));
  for (const L of H.stack(x, z, layers, { yaw: faceYaw(from, x, z, 0.06), res: 0.6 })) AREA[area].push(L);
};

// ---- 4. figures (drawn cards): knights, Ayyubid soldiers, riders, banners, jars -------------------------------------
const knight = (shield, pose) => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(C.mail); D.rect(g, -0.32, 0, 0.26, 1.2, 0.08); D.rect(g, 0.06, 0, 0.26, 1.2, 0.08);          // legs in mail
  g.fillStyle = ink('#4a3424'); D.rect(g, -0.36, 0, 0.32, 0.2, 0.08); D.rect(g, 0.04, 0, 0.32, 0.2, 0.08);      // boots
  if (pose === 'lance') { g.fillStyle = ink('#8a5a34'); D.rect(g, 0.44, 0.3, 0.1, 2.9); g.fillStyle = ink(C.red); D.poly(g, [[0.52, 3.12], [1.05, 2.96], [0.52, 2.78]]); }
  g.fillStyle = ink(C.mail); D.rect(g, -0.55, 1.45, 0.2, 0.9, 0.09); D.rect(g, 0.35, 1.45, 0.2, 0.9, 0.09);       // arms
  g.fillStyle = ink(C.white); D.poly(g, [[-0.45, 0.95], [0.45, 0.95], [0.36, 2.4], [-0.36, 2.4]]);                 // surcoat
  g.fillStyle = ink(C.red, 'print'); D.rect(g, -0.07, 1.25, 0.14, 0.95); D.rect(g, -0.3, 1.82, 0.6, 0.14);       // the cross
  g.fillStyle = ink('#7a5a2a', 'print'); D.rect(g, -0.4, 1.5, 0.8, 0.07);                                         // belt
  g.fillStyle = ink(C.steel); D.rect(g, -0.27, 2.38, 0.54, 0.62, 0.1);                                             // great helm
  g.fillStyle = ink('#2c2a28', 'print'); D.rect(g, -0.2, 2.72, 0.4, 0.06); D.rect(g, -0.03, 2.5, 0.06, 0.22);
  g.fillStyle = ink(shield); D.poly(g, [[-0.85, 2.05], [-0.25, 2.05], [-0.28, 1.45], [-0.55, 0.95], [-0.82, 1.45]]);  // kite shield
  g.fillStyle = ink(shield === C.white ? C.red : C.white, 'print'); D.rect(g, -0.58, 1.2, 0.06, 0.75); D.rect(g, -0.76, 1.7, 0.42, 0.06);
}, { w: 2.6, h: 3.2, name: 'knight' });
const soldier = (robe, shield, pose) => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink('#d9c49a'); D.rect(g, -0.3, 0, 0.25, 1.0, 0.08); D.rect(g, 0.05, 0, 0.25, 1.0, 0.08);         // trousers
  g.fillStyle = ink('#5a3a22'); D.rect(g, -0.34, 0, 0.3, 0.18, 0.08); D.rect(g, 0.04, 0, 0.3, 0.18, 0.08);
  if (pose === 'spear') { g.fillStyle = ink('#8a5a34'); D.rect(g, 0.4, 0.2, 0.09, 3.0); g.fillStyle = ink(C.steel); D.poly(g, [[0.36, 3.18], [0.53, 3.18], [0.445, 3.52]]); }
  if (pose === 'bow') { g.fillStyle = ink('#7a4a26'); D.poly(g, [[0.4, 1.0], [0.54, 1.0], [0.9, 1.9], [0.54, 2.8], [0.4, 2.8], [0.76, 1.9]]); }
  g.fillStyle = ink(robe); D.rect(g, -0.52, 1.4, 0.2, 0.85, 0.09); D.rect(g, 0.32, 1.4, 0.2, 0.85, 0.09);           // sleeves
  g.fillStyle = ink(robe); D.poly(g, [[-0.48, 0.8], [0.48, 0.8], [0.36, 2.35], [-0.36, 2.35]]);                     // kaftan
  g.fillStyle = ink(P2.shade(robe, 0.35), 'print'); D.rect(g, -0.05, 0.85, 0.1, 1.45); D.rect(g, -0.44, 0.8, 0.88, 0.08);
  g.fillStyle = ink(C.yellow, 'print'); D.rect(g, -0.4, 1.52, 0.8, 0.09);                                           // sash
  g.fillStyle = ink(C.skin); D.ell(g, 0, 2.62, 0.25, 0.28);                                                         // face
  g.fillStyle = ink(C.beard, 'print'); D.poly(g, [[-0.22, 2.55], [0.22, 2.55], [0.12, 2.36], [0, 2.32], [-0.12, 2.36]]);
  g.fillStyle = ink('#2a1608', 'print'); D.ell(g, -0.09, 2.66, 0.03, 0.035); D.ell(g, 0.09, 2.66, 0.03, 0.035);
  g.fillStyle = ink(C.cream); D.rect(g, -0.3, 2.78, 0.6, 0.24, 0.1);                                                 // turban
  g.fillStyle = ink(C.steel); D.poly(g, [[-0.18, 2.98], [0.18, 2.98], [0, 3.3]]);                                    // helmet spike
  g.fillStyle = ink(P2.shade(C.cream, -0.2), 'print'); D.rect(g, -0.3, 2.86, 0.6, 0.04);
  if (shield) { g.fillStyle = ink(shield); D.ell(g, -0.62, 1.6, 0.36, 0.36); g.fillStyle = ink(C.gold, 'print'); D.ell(g, -0.62, 1.6, 0.09, 0.09); g.fillStyle = ink(P2.shade(shield, 0.4), 'print'); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; D.ell(g, -0.62 + Math.cos(a) * 0.26, 1.6 + Math.sin(a) * 0.26, 0.03, 0.03); } }
}, { w: 2.4, h: 3.6, name: 'soldier' });
const rider = (horse, robe, flag) => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(P2.shade(horse, -0.25)); D.ell(g, 1.25, 1.7, 0.18, 0.55, 0.5);                                 // tail
  g.fillStyle = ink(horse); for (const lx of [-0.75, -0.45, 0.55, 0.85]) D.rect(g, lx, 0, 0.18, 1.3, 0.06);        // legs
  g.fillStyle = ink('#3a2a1e', 'print'); for (const lx of [-0.75, -0.45, 0.55, 0.85]) D.rect(g, lx, 0, 0.18, 0.12);
  g.fillStyle = ink(horse); D.ell(g, 0.05, 1.55, 1.1, 0.48);                                                         // body
  D.poly(g, [[-0.6, 1.6], [-1.05, 2.5], [-0.82, 2.62], [-0.35, 1.9]]); D.ell(g, -1.08, 2.45, 0.32, 0.18, -0.5);      // neck, head
  g.fillStyle = ink(P2.shade(horse, -0.3), 'print'); D.rect(g, -0.95, 2.45, 0.35, 0.06); D.ell(g, -1.2, 2.5, 0.03, 0.03);
  g.fillStyle = ink(C.red); D.poly(g, [[-0.3, 1.95], [0.55, 1.95], [0.65, 1.3], [-0.4, 1.3]]);                       // saddle cloth
  g.fillStyle = ink(C.yellow, 'print'); D.rect(g, -0.38, 1.36, 1.0, 0.07);
  if (flag) { g.fillStyle = ink('#7a4a26'); D.rect(g, 0.5, 2.0, 0.08, 2.9); g.fillStyle = ink(flag); D.poly(g, [[0.58, 4.85], [1.45, 4.7], [1.25, 4.4], [1.45, 4.1], [0.58, 4.0]]); g.fillStyle = ink(C.green, 'print'); D.rect(g, 0.58, 4.32, 0.85, 0.08); }
  g.fillStyle = ink(robe); D.poly(g, [[-0.25, 1.8], [0.3, 1.8], [0.22, 3.0], [-0.18, 3.0]]); D.rect(g, 0.1, 2.3, 0.45, 0.16, 0.07);   // rider
  g.fillStyle = ink(C.skin); D.ell(g, 0.02, 3.22, 0.2, 0.23);
  g.fillStyle = ink(C.beard, 'print'); D.poly(g, [[-0.17, 3.15], [0.19, 3.15], [0.1, 2.98], [-0.08, 2.98]]);
  g.fillStyle = ink(C.cream); D.rect(g, -0.24, 3.36, 0.5, 0.22, 0.1);
  g.fillStyle = ink(C.gold, 'print'); D.ell(g, 0.01, 3.47, 0.05, 0.05);
}, { w: 3.2, h: 5, name: 'rider' });
const banner = (cloth, mark) => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink('#6e4428'); D.rect(g, -0.07, 0, 0.14, 4.4); g.fillStyle = ink(C.gold); D.ell(g, 0, 4.45, 0.14, 0.14);
  g.fillStyle = ink(cloth); D.poly(g, [[0.07, 4.2], [1.9, 4.05], [1.55, 3.45], [1.9, 2.85], [0.07, 2.7]]);
  if (mark === 'cross') { g.fillStyle = ink(C.red, 'print'); D.rect(g, 0.7, 2.85, 0.24, 1.25); D.rect(g, 0.25, 3.4, 1.18, 0.22); }
  else { g.fillStyle = ink(C.green, 'print'); D.rect(g, 0.07, 3.82, 1.75, 0.13); D.rect(g, 0.07, 2.95, 1.75, 0.13); g.fillStyle = ink('#b8862a', 'print'); D.ell(g, 0.85, 3.42, 0.2, 0.2); }
}, { w: 4.0, h: 4.7, name: 'banner' });
const jar = () => P2.drawnPiece((g, ink) => { g.fillStyle = ink(C.terra); D.ell(g, 0, 0.55, 0.42, 0.55); D.rect(g, -0.18, 0.95, 0.36, 0.3, 0.05); g.fillStyle = ink(P2.shade(C.terra, -0.25), 'print'); D.rect(g, -0.38, 0.5, 0.76, 0.06); g.fillStyle = ink(C.cream, 'print'); for (let i = 0; i < 5; i++) D.ell(g, -0.25 + i * 0.125, 0.72, 0.03, 0.03); }, { w: 1, h: 1.3, name: 'jar' });
const crossFinial = () => P2.fromDrawing((g) => { D.rect(g, -0.08, 0, 0.16, 1.4); D.rect(g, -0.4, 0.85, 0.8, 0.16); }, { w: 1, h: 1.5, name: 'cross' });
const crescentFinial = () => P2.fromDrawing((g) => { D.rect(g, -0.07, 0, 0.14, 0.9); D.ell(g, 0, 0.6, 0.16, 0.16); D.ell(g, 0, 0.94, 0.13, 0.13); g.beginPath(); for (let i = 0; i <= 20; i++) { const a = Math.PI * (0.15 + 1.7 * i / 20); g.lineTo(Math.cos(a + Math.PI / 2) * 0.4, 1.4 + Math.sin(a + Math.PI / 2) * 0.4); } for (let i = 20; i >= 0; i--) { const a = Math.PI * (0.25 + 1.5 * i / 20); g.lineTo(Math.cos(a + Math.PI / 2) * 0.3, 1.47 + Math.sin(a + Math.PI / 2) * 0.32); } g.closePath(); g.fill(); }, { w: 1, h: 1.9, name: 'crescent' });
const plain = (c) => (P) => { P.gradient(P2.shade(c, 0.12), P2.shade(c, -0.12), 0.5); P.felt(0.4); P.innerShade(P2.shade(c, -0.5), { alpha: 0.3, blurPx: 6 }); };

// stamped prints: one print, many cards (three.js recipe section 9); turned and scaled per card
const STAMP = {};
const stamp = (key, make) => { if (!STAMP[key]) { const piece = typeof make === 'function' ? make() : make; STAMP[key] = { pts: piece[0], m: H.printed(piece[0], piece[1]) }; } return STAMP[key]; };
const figure = (key, make, x, z, from, o = {}) => { const s = stamp(key, make); return put(s.pts, null, { materials: s.m, x, z, yaw: faceYaw(from, x, z, 0.18), scale: o.scale ?? between(0.92, 1.06), sway: 0, ...o }); };

// ---- 5. pieces of the world -----------------------------------------------------------------------------------------
const OLIVES = [0, 1, 2].map((i) => { const h = 4.2 + i * 0.5, w = h * 1.05; return [P2.roughen(P2.shape.radial(rnd, { cy: h * 0.62, rx: w / 2, ry: h * 0.36, lobes: 8, depth: 0.14, stalk: { w: w * 0.12, base: 0 } }), rnd), olivePrint(i % 2 ? C.oliveB : C.olive)]; });
const olive = (x, z, from, scale = between(0.9, 1.2)) => { const [pts, paint] = OLIVES[Math.floor(rnd() * 3)]; return put(pts, paint, { x, z, cross: true, yaw: crossYaw(from, x, z), scale, sway: 0.5 }); };
const cypress = (x, z, from) => {
  const h = between(6.5, 8.5), w = h * 0.28, right = [];
  for (let i = 0; i <= 20; i++) { const t = i / 20, y = h * (0.06 + 0.94 * t), r = (w / 2) * Math.sin(Math.min(1, (1 - t) * 1.3) * Math.PI / 2) * (0.82 + 0.18 * Math.sin(t * Math.PI)); right.push([Math.max(0.04, r), y]); }
  const full = [[w * 0.12, 0], ...right, ...right.map(([px, py]) => [-px, py]).reverse(), [-w * 0.12, 0]];
  return put(P2.roughen(full, rnd, { amp: 0.03 }), cypressPrint, { x, z, cross: true, yaw: crossYaw(from, x, z), sway: 0.4 });
};
const palm = (x, z, from) => { const h = between(6.5, 8); const pts = P2.fromDrawing((g) => { D.rect(g, -0.12, 0, 0.24, h * 0.75); for (let i = 0; i < 9; i++) { const a = Math.PI * (0.05 + 0.9 * i / 8); D.ell(g, Math.cos(a) * 1.15, h * 0.74 + Math.sin(a) * 0.55, 1.25, 0.24, a); } }, { w: 5.4, h: h + 1.2, name: 'palm' }); return put(pts, palmPrint, { x, z, cross: true, yaw: crossYaw(from, x, z), sway: 0.6 }); };
const rock = (x, z, from, w = between(2.2, 3.6), col = C.rock) => put(P2.roughen(mound(w, w * 0.6, 4, 0.12), rnd), rockPrint(col), { x, z, yaw: faceYaw(from, x, z) });
const shrub = (x, z, from, col = '#8f8a50', flower = '#c9583a') => { const w = between(2.2, 3.4); return put(P2.roughen(mound(w, w * 0.5, 7, 0.22), rnd), shrubPrint(col, flower), { x, z, yaw: faceYaw(from, x, z), sway: 0.5 }); };
// a limestone house: a folded box with a flat lid (and sometimes a small dome on the lid)
const house = (x, z, from, { w = between(3.4, 5), d = between(3, 4.2), h = between(2.8, 4.2), col = rnd() < 0.5 ? C.stone : C.stoneB, dome = false, door = rnd() < 0.5, yaw = null } = {}) => {
  const fp = [[-w / 2, 0], [w / 2, 0], [w / 2, -d], [-w / 2, -d]];
  const n = prismFold(fp, { h, roof: 'flat', center: true, paper: H.paper, seed: Math.floor(rnd() * 1e4), paints: { wall: [stoneWall(col, { win: 1, door }), stoneWall(P2.shade(col, -0.05), { win: 0.6 }), stoneWall(col, { win: 0.5 }), stoneWall(P2.shade(col, -0.05), { win: 0.6 })], roof: roofPrint(C.roofTop) }, print: H.cardOpts(x, z) });
  const hh = node(n, h, { x, z, yaw: yaw ?? faceYaw(from, x, z, 0.3) });
  if (dome) { const r = Math.min(w, d) * 0.32; const dp = []; for (let i = 0; i <= 16; i++) { const a = Math.PI * i / 16; dp.push([Math.cos(a) * r, Math.sin(a) * r * 1.05]); } dp[0][1] = 0; dp[16][1] = 0; put(dp, roofPrint('#efe0bc'), { parent: n.userData.top, x: 0, z: 0, cross: true, yaw: 0.6, order: hh.order + 0.4 }); }
  return hh;
};

// ---- 6. the printed page ----------------------------------------------------------------------------------------------
const ROAD = P2.pathLine([[3, 46], [6, 30], [2, 14], [-2, 2], [1, -12], [0, -26], [0, -31]]);
const ROAD_C = P2.pathLine([[-2, 4], [-14, 8], [-30, 12], [-44, 15], [-52, 16]]);
const ROAD_H = P2.pathLine([[1, -8], [14, -2], [28, 6], [40, 12], [46, 16]]);
const LAKE = Array.from({ length: 48 }, (_, i) => { const a = i / 48 * Math.PI * 2, w = 1 + 0.08 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5); return [84 + Math.cos(a) * 16 * w, -8 + Math.sin(a) * 26 * w]; });
const CITY = [[-14, -30], [14, -30], [21, -42], [14, -56], [-14, -56], [-21, -42]];   // the walls' plan
const inPoly = (x, z, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const roadDist = (x, z) => Math.min(ROAD.dist(x, z), ROAD_C.dist(x, z), ROAD_H.dist(x, z));
const BURNS = [[42, 2, 3.2], [60, 4, 2.8], [47, 20, 3], [62, 18, 2.4], [36, 12, 2.2], [56, -4, 2.2]];
H.printGround(({ g, ppu, X, Z, rnd: r, washes, torn, bandOf, ribbon, drifts, water }) => {
  washes([C.wash, C.wash, C.washWarm, C.washWarm, '#cfc4a4']);
  // olive-grove soil and dry golden fields: torn paper patches
  for (const [fx, fz, fw, fd, fa, col] of [[-20, -18, 14, 9, 0.2, C.soil], [22, -20, 12, 8, -0.3, C.soil], [-30, 30, 16, 10, 0.1, C.straw], [30, 30, 14, 10, -0.2, C.straw], [44, -12, 18, 9, 0.15, C.strawB], [62, 26, 14, 8, -0.1, C.straw], [-66, -6, 14, 9, 0.3, C.soil], [-40, -2, 12, 7, -0.2, C.straw]]) {
    const ca = Math.cos(fa), sa = Math.sin(fa), corner = ([u, v]) => [fx + u * ca - v * sa, fz + u * sa + v * ca];
    torn([[-fw / 2, -fd / 2], [fw / 2, -fd / 2], [fw / 2, fd / 2], [-fw / 2, fd / 2]].map(corner), P2.rgba(col, 0.75));
    g.save(); g.translate(X(fx), Z(fz)); g.rotate(fa); g.strokeStyle = P2.rgba(P2.shade(col, -0.3), 0.4); g.lineWidth = 0.2 * ppu;
    for (let k = -fd / 2 + 0.8; k < fd / 2 - 0.4; k += 1.1) { g.beginPath(); g.moveTo((-fw / 2 + 0.6) * ppu, k * ppu); g.lineTo((fw / 2 - 0.6) * ppu, (k + 0.25) * ppu); g.stroke(); }
    g.restore();
  }
  // the lake of Tiberias beside Hattin
  water(LAKE, { colors: [C.lake, C.lakeDeep], rim: '#eadfc4', markColor: 'rgba(246,240,224,0.8)', flow: 0.3, foam: 'rgba(250,244,230,0.6)' });
  // burnt brush at Hattin: torn grey-brown patches with ash flecks
  for (const [bx, bz, br] of BURNS) { const pts = Array.from({ length: 18 }, (_, i) => { const a = i / 18 * 6.283; return [bx + Math.cos(a) * br * (0.8 + r() * 0.4), bz + Math.sin(a) * br * 0.7 * (0.8 + r() * 0.4)]; }); torn(pts, P2.rgba(C.burnt, 0.7), 'rgba(240,230,210,0.4)'); for (let k = 0; k < 30; k++) { g.fillStyle = P2.rgba(r() < 0.5 ? '#5e5248' : '#efe4cc', 0.6); g.beginPath(); g.arc(X(bx + (r() - 0.5) * br * 1.6), Z(bz + (r() - 0.5) * br), 0.08 * ppu, 0, 7); g.fill(); } }
  // the camp: trampled earth
  torn(Array.from({ length: 20 }, (_, i) => { const a = i / 20 * 6.283; return [CAMP[0] + Math.cos(a) * 17 * (0.9 + r() * 0.15), CAMP[1] + Math.sin(a) * 11 * (0.9 + r() * 0.15)]; }), P2.rgba('#e2cc9c', 0.8));
  // inside the walls: pale stone paving, and the raised temple court as a lighter paved region
  torn(CITY.map(([x, z]) => [x * 0.97, J[1] + (z - J[1]) * 0.97]), P2.rgba(C.plaza, 0.85));
  torn([[-1, -38], [11, -38], [11, -50], [-1, -50]], '#f2e6c8');
  g.save(); g.strokeStyle = P2.rgba(C.stoneShade, 0.45); g.lineWidth = 0.08 * ppu; for (let x = -0.5; x < 11; x += 1.2) { g.beginPath(); g.moveTo(X(x), Z(-38.3)); g.lineTo(X(x), Z(-49.7)); g.stroke(); } for (let z = -38.6; z > -50; z -= 1.2) { g.beginPath(); g.moveTo(X(-0.7), Z(z)); g.lineTo(X(10.7), Z(z)); g.stroke(); } g.restore();
  // the roads: torn strips of pale stone, a worn centre, a darker fringe and grit
  for (const [L, half] of [[ROAD, 1.5], [ROAD_C, 1.2], [ROAD_H, 1.2]]) {
    torn(bandOf(L.pts, (u) => half + Math.sin(u * 23) * 0.12), C.road);
    g.strokeStyle = P2.rgba('#fbf2dc', 0.5); g.lineWidth = half * 0.7 * ppu; g.lineCap = 'round'; g.beginPath(); L.pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke();
    for (let k = 0; k < L.pts.length * 6; k++) { const [x, z] = L.pts[Math.floor(r() * L.pts.length)]; g.fillStyle = r() < 0.6 ? P2.rgba(P2.shade(C.road, -0.32), 0.55) : P2.rgba('#fff6e2', 0.7); g.beginPath(); g.ellipse(X(x + (r() - 0.5) * half * 1.5), Z(z + (r() - 0.5) * half * 1.5), 0.08 * ppu, 0.06 * ppu, r() * 3, 0, 7); g.fill(); }
  }
  void ribbon;
  // sparse dry grass ticks and small stones gathered in drifts
  drifts((x, y) => { if (r() < 0.7) { g.strokeStyle = P2.rgba(r() < 0.5 ? '#9a8a52' : '#b39a5c', 0.7); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - 4 - r() * 4); g.stroke(); } else { g.fillStyle = P2.rgba(r() < 0.5 ? '#bfa682' : '#efe2c4', 0.8); g.beginPath(); g.ellipse(x, y, 2.2, 1.6, r() * 3, 0, 7); g.fill(); } });
});

// ---- 7. Jerusalem -----------------------------------------------------------------------------------------------------
CUR = 'J';
const VJ = VIEW.J;
const wallPaint = (len, face) => (P) => { const { box } = P; const col = face ? C.stone : C.stoneShade;
  P.gradient(P2.shade(col, 0.06), P2.shade(col, -0.12), 0.6); P.felt(0.45);
  P.marks('brick', { color: P2.shade(col, -0.32), alpha: 0.4, size: 0.1 });
  P.layer((g) => g.fillRect(box.x0 - 1, box.y1 - 1.25, box.w + 2, 0.22), P2.shade(col, 0.1), { lip: 0.8 });   // the walk's coping
  P.layer((g) => g.fillRect(box.x0 - 1, box.y0 - 0.1, box.w + 2, 0.6), P2.shade(col, -0.16));
  P.layer((g) => { for (let x = box.x0 + 1.2; x < box.x1 - 0.8; x += 2.4) { g.fillRect(x, box.y0 + box.h * 0.55, 0.14, 0.55); } }, '#4b2f1e', { lip: 0.6 });   // arrow slits
  P.innerShade(P2.shade(col, -0.55), { alpha: 0.28, blurPx: 9 }); void len; };
const merlons = (len, h) => { const p = [[len / 2, 0], [len / 2, h]]; const n = Math.max(2, Math.round(len / 1.4)); for (let i = 0; i < n; i++) { const x1 = len / 2 - (i / n) * len, x2 = len / 2 - ((i + 0.55) / n) * len, x3 = len / 2 - ((i + 1) / n) * len; p.push([x1, h + 0.8], [x2, h + 0.8], [x2, h], [x3, h]); } p.push([-len / 2, h], [-len / 2, 0]); return p.filter((q, i, a) => i === 0 || q[0] !== a[i - 1][0] || q[1] !== a[i - 1][1]); };
const WALL_H = 5.2;
// a stretch of wall: a battlemented front card and a back card on ONE hinge (layered: the wall's thickness reads)
const wallRun = (a, b) => {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2;
  let yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);                    // the card's +x runs from a to b
  const toCam = Math.atan2(VJ[0] - x, VJ[2] - z); if (Math.cos(yaw - toCam) < 0) yaw += Math.PI;   // the printed face toward the camera
  const front = { pts: merlons(len, WALL_H), paint: wallPaint(len, true), z: 0.9 }, back = { pts: P2.shape.rect(len * 0.98, WALL_H - 0.4), paint: wallPaint(len, false), z: 0 };
  const n = layeredCard([back, front], H.cardOpts(x, z));
  return node(n, WALL_H, { x, z, yaw });
};
const tower = (x, z, { s = 4.2, h = 8, banner: withBanner = true } = {}) => {
  const fp = [[-s / 2, 0], [s / 2, 0], [s / 2, -s], [-s / 2, -s]];
  const n = prismFold(fp, { h, roof: 'flat', center: true, paper: H.paper, seed: Math.floor(rnd() * 1e4), paints: { wall: stoneWall(C.stone, { win: 0.5, tall: true, vents: true }), roof: roofPrint(C.stoneB) }, print: H.cardOpts(x, z) });
  const t = node(n, h, { x, z, yaw: faceYaw(VJ, x, z, 0.1) });
  // a merlon crown on the lid, and two banners: the Crusader one up from the start, the Ayyubid one flat until its cue
  put(merlons(s * 0.95, 0.2), stoneWall(C.stone, { win: 0 }), { parent: n.userData.top, x: 0, z: s * 0.45, yaw: 0, order: t.order + 0.3 });
  if (withBanner) {
    const cb = stamp('bannerCross', () => banner(C.white, 'cross')), ab = stamp('bannerAyy', () => banner(C.yellow, 'ayy'));
    STORY.crossBanners.push(put(cb.pts, null, { materials: cb.m, parent: n.userData.top, x: -0.4, z: -0.6, yaw: 0.25, scale: 0.85, sway: 0.4, order: t.order + 0.5 }));
    const a = put(ab.pts, null, { materials: ab.m, parent: n.userData.top, x: 0.5, z: -1.0, yaw: -0.2, scale: 0.9, sway: 0.4, order: t.order + 0.6 });
    STORY.ayyBanners.push(a); STORY.hidden.push(a);
  }
  return t;
};
{
  // the walls: front (with the gate), the angled sides, the back; towers at the corners and beside the gate
  const [p0, p1, p2, p3, p4, p5] = CITY;
  wallRun(p0, [-2.4, -30]); wallRun([2.4, -30], p1); wallRun(p1, p2); wallRun(p5, p0); wallRun(p2, p3); wallRun(p4, p5); wallRun(p3, p4);
  // the gate: an arched gatehouse card between two towers
  { const gp = P2.fromDrawing((g) => { D.rect(g, -3, 0, 6, 6.4); for (let i = 0; i < 4; i++) D.rect(g, -3 + i * 1.75, 6.3, 0.85, 0.9); }, { w: 6.4, h: 7.4, name: 'gatehouse' });
    put(gp, (P) => { stoneWall(C.stoneB, { win: 0 })(P); const { box } = P; P.layer((g) => polyFill(g, archPts(0, box.y0, 2.6, 4.4, 14)), '#5a3a22', { lip: 0.8 }); P.marks('stripe', { color: '#3e2616', alpha: 0.35, size: 0.03, region: { x0: -1.3, x1: 1.3, y0: box.y0, y1: box.y0 + 3.6 } }); P.layer((g) => { g.fillRect(-1.7, box.y0 + 4.7, 3.4, 0.35); }, C.gold, { lip: 0.6 }); }, { x: 0, z: -29.6, yaw: faceYaw(VJ, 0, -29.6, 0.04) }); }
  tower(-4.2, -29.4, { s: 3.4, h: 8.4 }); tower(4.2, -29.4, { s: 3.4, h: 8.4 });
  tower(p0[0], p0[1]); tower(p1[0], p1[1]); tower(p2[0], p2[1], { h: 7.4 }); tower(p5[0], p5[1], { h: 7.4 });
  tower(p3[0], p3[1], { banner: false, h: 7 }); tower(p4[0], p4[1], { banner: false, h: 7 });
  tower(-10.5, -34.5, { s: 5, h: 10.5 });                                    // the citadel (Tower of David)
  // the Dome of the Rock on its pale court: an octagonal fold, a drum, the golden dome (a slotted cross) on its lid
  {
    const x = 5, z = -44.5, R = 3.6, fp = Array.from({ length: 8 }, (_, i) => { const a = Math.PI / 2 + Math.PI / 8 + i * Math.PI / 4; return [Math.cos(a) * R, -Math.sin(a) * R]; }).reverse();
    const oct = prismFold(fp, { h: 4.4, roof: 'flat', center: true, paper: H.paper, seed: 583, paints: { wall: shrineWall, roof: roofPrint('#d9cfb8') }, print: H.cardOpts(x, z) });
    const o = node(oct, 4.4, { x, z, yaw: faceYaw(VJ, x, z, 0.05) });
    const drum = P2.shape.rect(3.6, 1.4);
    put(drum, (P) => { const { box } = P; P.fill(C.tile); P.marks('scale', { color: C.teal, alpha: 0.5, size: 0.14 }); P.layer((g) => { for (let i = 0; i < 5; i++) polyFill(g, archPts(box.x0 + box.w * (i + 0.5) / 5, box.y0 + 0.25, 0.32, 0.8)); }, '#2b3f5a'); P.innerShade('#1a2a40', { alpha: 0.3, blurPx: 6 }); }, { parent: oct.userData.top, x: 0, z: 0, cross: true, yaw: 0.7, order: o.order + 0.3 });
    const dp = []; for (let i = 0; i <= 24; i++) { const a = Math.PI * i / 24; dp.push([Math.cos(a) * 1.85, 1.4 + Math.sin(a) * 2.3 * (1 + 0.12 * Math.sin(a) ** 6)]); } dp.push([-1.85, 1.4], [-1.85, 1.38]); const domePts = [[1.85, 1.38], ...dp.slice(0, -2), [-1.85, 1.38]];
    const dm = put(domePts, domePrint, { parent: oct.userData.top, x: 0, z: 0, cross: true, yaw: 0.7, order: o.order + 0.4 });
    void dm;
    STORY.domeCross = put(crossFinial(), plain(C.gold), { parent: oct.userData.top, x: 0, z: 0.05, yaw: 0, scale: 1.3, order: o.order + 0.6 });
    STORY.domeCross.group.position.y += 3.8;
    STORY.crescent = put(crescentFinial(), plain(C.gold), { parent: oct.userData.top, x: 0, z: -0.05, yaw: 0, scale: 1.3, order: o.order + 0.7 });
    STORY.crescent.group.position.y += 3.8; STORY.hidden.push(STORY.crescent);
    for (const [dx, dz] of [[-4.5, 3.2], [4.6, 3.4], [-4.8, -3], [4.4, -3.2]]) cypress(x + dx, z + dz, VJ);
  }
  // houses: a packed town inside the walls (rows, a few with small domes), keeping the court and the gate lane clear
  for (let gz = -33.5; gz > -54; gz -= 4.6) for (let gx = -17; gx < 18; gx += 5.2) {
    const x = gx + (rnd() - 0.5) * 1.6, z = gz + (rnd() - 0.5) * 1.4;
    if (!inPoly(x, z, CITY.map(([px, pz]) => [px * 0.86, J[1] + (pz - J[1]) * 0.84]))) continue;
    if (x > -2.5 && x < 12.5 && z < -36.5 && z > -51.5) continue;           // the temple court
    if (Math.abs(x) < 3 && z > -37) continue;                               // the gate lane
    if (Math.hypot(x + 10.5, z + 34.5) < 4.6 || Math.hypot(x + 8.5, z + 45) < 5.2) continue;   // the citadel, the church
    house(x, z, VJ, { dome: rnd() < 0.25, h: between(2.8, 4.4) + (z < -46 ? 0.8 : 0) });
  }
  // the church of the Holy Sepulchre: a bigger fold with a grey dome, on the west side
  house(-8.5, -45, VJ, { w: 6, d: 5, h: 5.2, col: '#ddc8a0', dome: true, door: true });
  // olive groves and cypresses outside the walls, rocks and thorn shrubs along the road
  for (const [x, z, w, h] of [[-24, -70, 30, 8], [16, -74, 34, 9], [46, -62, 22, 6.5], [-50, -56, 24, 7], [-6, -84, 40, 10]]) farHills(x, z, VJ, w, h, '#b3ab7c', 'J');
  for (let k = 0; k < 85; k++) {
    const x = between(-46, 46), z = between(-66, -6);
    if (inPoly(x, z, CITY.map(([px, pz]) => [px * 1.18, J[1] + (pz - J[1]) * 1.15])) || roadDist(x, z) < 3) { continue; }
    const r = rnd();
    if (r < 0.5) olive(x, z, VJ); else if (r < 0.62) cypress(x, z, VJ); else if (r < 0.8) rock(x, z, VJ); else shrub(x, z, VJ);
  }
  for (let k = 0; k < 14; k++) { const z = between(-27, -4), x = ROAD.pts.reduce((m, p) => (Math.abs(p[1] - z) < Math.abs(m[1] - z) ? p : m))[0] + (rnd() < 0.5 ? -1 : 1) * between(3, 6); if (rnd() < 0.5) rock(x, z, VJ, between(1.6, 2.6)); else shrub(x, z, VJ, '#8f8a50', rnd() < 0.5 ? '#c9583a' : '#efe0b4'); }
  // jars and a small market by the gate (inside life), and the Ayyubid army that arrives at the gate in 1187
  for (const [x, z] of [[-6.5, -27], [-5.6, -26.2], [6.2, -26.6]]) { const s = stamp('jar', jar); put(s.pts, null, { materials: s.m, x, z, yaw: faceYaw(VJ, x, z), scale: 1.2 }); }
  const army = [['riderSal', () => rider(C.horseW, C.green, C.yellow), 0.2, -25.6, 1.2], ['riderA', () => rider(C.horse, '#a8552c', C.yellow), -4.6, -24.4, 1.05], ['riderB', () => rider('#7a5034', C.greenB, null), 4.9, -24.6, 1.05],
    ['sp1', () => soldier(C.green, '#a8552c', 'spear'), -2.4, -22.4, 1.05], ['sp2', () => soldier('#b5653a', C.green, 'spear'), 2.5, -22.2, 1.05], ['bw1', () => soldier(C.greenB, null, 'bow'), -7.2, -22, 1.05], ['sp3', () => soldier(C.green, C.terra, 'spear'), 7.4, -22.3, 1.05]];
  for (const [key, make, x, z, s] of army) { const h = figure(key, make, x, z, VJ, { scale: s }); STORY.gateArmy.push(h); STORY.hidden.push(h); }
  // big blurred olives at the bottom edge of the Jerusalem shots
  for (const [x, z, s] of [[-12, -6, 2.0], [11, -4, 2.2], [-3, 2, 1.8], [16, 4, 1.9]]) olive(x, z, VJ, s);
}

// ---- 8. the Ayyubid camp ----------------------------------------------------------------------------------------------
CUR = 'CAMP';
const VC = VIEW.CAMP;
const tentPaint = (a, b) => (P) => { const { box } = P; P.fill(a); P.marks('stripe', { color: b, alpha: 0.8, size: 0.09 }); P.layer((g) => g.fillRect(box.x0 - 1, box.y0 - 0.1, box.w + 2, 0.35), P2.shade(b, -0.15)); P.felt(0.4); P.innerShade('#4a2a14', { alpha: 0.3, blurPx: 8 }); };
const tentRoof = (a, b) => (P) => { const { box } = P; P.gradient(P2.shade(a, 0.1), P2.shade(a, -0.1), 0.5); P.felt(0.4); P.layer((g) => { g.fillRect(box.x0 - 1, box.y0 - 0.1, box.w + 2, box.h * 0.12); }, b, { lip: 0.7 }); P.marks('tick', { color: P2.shade(a, -0.3), alpha: 0.35, size: 0.05 }); };
const tent = (x, z, { r = between(2.2, 3), h = between(1.6, 2.2), roofH = between(2, 2.8), cols = [C.tent, '#c4834a'], big = false, from = VC } = {}) => {
  const n = 8, fp = Array.from({ length: n }, (_, i) => { const a = Math.PI / 2 + Math.PI / n + i * 2 * Math.PI / n; return [Math.cos(a) * r, -Math.sin(a) * r]; }).reverse();
  const t = prismFold(fp, { h, roof: 'pyramid', roofH, center: true, paper: H.paper, seed: Math.floor(rnd() * 1e4), paints: { wall: tentPaint(cols[0], cols[1]), roof: [tentRoof(cols[0], cols[1]), tentRoof(P2.shade(cols[0], -0.05), cols[1])] }, print: H.cardOpts(x, z) });
  const hh = node(t, h + roofH, { x, z, yaw: faceYaw(from, x, z, 0.4) });
  if (big) { const ab = stamp('bannerAyy', () => banner(C.yellow, 'ayy')); const b = put(ab.pts, null, { materials: ab.m, x: x + r * 0.2, z: z - 0.2, yaw: faceYaw(VC, x, z, 0.1), scale: 1.25, sway: 0.4 }); b.order = hh.order + 0.4; }
  return hh;
};
{
  const [cx, cz] = CAMP;
  tent(cx + 1, cz - 5, { r: 4.2, h: 2.8, roofH: 3.8, cols: [C.cream, C.green], big: true });       // Salahuddin's tent
  const ring = [[-9, -6], [-13, 0], [-8, 5], [9, -6], [13, -1], [8, 5], [-3, -10], [6, -11], [-14, -9], [15, -9], [0, 8]];
  ring.forEach(([dx, dz], i) => tent(cx + dx + (rnd() - 0.5), cz + dz + (rnd() - 0.5), { cols: [[C.tent, '#c4834a'], [C.tent, C.green], ['#e7d2a6', '#b5653a']][i % 3] }));
  // Salahuddin before his tent, his riders, the soldiers gathering in groups
  figure('riderSal', () => rider(C.horseW, C.green, C.yellow), cx + 0.5, cz + 1.4, VC, { scale: 1.2 });
  figure('riderA', () => rider(C.horse, '#a8552c', C.yellow), cx - 3.6, cz + 2.6, VC);
  figure('riderB', () => rider('#7a5034', C.greenB, null), cx + 4.8, cz + 2.8, VC);
  const kinds = [['sp1', () => soldier(C.green, '#a8552c', 'spear')], ['sp2', () => soldier('#b5653a', C.green, 'spear')], ['bw1', () => soldier(C.greenB, null, 'bow')], ['sp3', () => soldier(C.green, C.terra, 'spear')]];
  for (let k = 0; k < 18; k++) { const row = Math.floor(k / 6), x = cx - 6.5 + (k % 6) * 2.5 + (row % 2) * 1.2 + (rnd() - 0.5) * 0.5, z = cz + 5.5 + row * 1.9 + (rnd() - 0.5) * 0.4; const [key, make] = kinds[Math.floor(rnd() * kinds.length)]; figure(key, make, x, z, VC); }
  // banners along the front, palms and a well, jars, camp fires (smoke below)
  for (const dx of [-9, 9.5]) { const ab = stamp('bannerAyy', () => banner(C.yellow, 'ayy')); put(ab.pts, null, { materials: ab.m, x: cx + dx, z: cz + 4, yaw: faceYaw(VC, cx + dx, cz + 4, 0.1), scale: 1.1, sway: 0.4 }); }
  for (const [dx, dz] of [[-17, -4], [-18, 4], [17, 2], [18, -6], [-5, -15], [7, -15], [-20, -12]]) palm(cx + dx, cz + dz, VC);
  { const wp = P2.fromDrawing((g) => { D.rect(g, -0.9, 0, 1.8, 0.9, 0.12); D.rect(g, -0.8, 0.8, 0.12, 1.1); D.rect(g, 0.68, 0.8, 0.12, 1.1); D.rect(g, -0.9, 1.8, 1.8, 0.15); }, { w: 2, h: 2.1, name: 'well' }); put(wp, (P) => { stoneWall(C.stoneB, { win: 0 })(P); }, { x: cx - 13, z: cz + 6, yaw: faceYaw(VC, cx - 13, cz + 6), scale: 1.3 }); }
  for (const [dx, dz] of [[-11.5, 7], [-11, 7.6], [11, 6.5], [11.6, 7.1], [3.6, -1]]) { const s = stamp('jar', jar); put(s.pts, null, { materials: s.m, x: cx + dx, z: cz + dz, yaw: faceYaw(VC, cx + dx, cz + dz), scale: between(1.1, 1.4) }); }
  for (let k = 0; k < 10; k++) { const x = cx + between(-24, 24), z = cz + between(-16, 16); if (Math.abs(x - cx) < 17 && Math.abs(z - cz) < 12) continue; if (rnd() < 0.5) rock(x, z, VC); else shrub(x, z, VC, '#8f8a50', '#efe0b4'); }
  for (const [x, z, s] of [[cx - 9, cz + 20, 2.0], [cx + 10, cz + 21, 1.8]]) { if (rnd() < 2) palm(x, z, VC); void s; }
  for (const [x, z] of [[cx - 2, cz + 21], [cx + 4, cz + 19]]) rock(x, z, VC, 4.5);
  for (const [x, z, w, h] of [[cx - 14, cz - 26, 30, 7.5], [cx + 16, cz - 30, 32, 8.5], [cx, cz - 42, 40, 10]]) farHills(x, z, VC, w, h, '#c2ae7e', 'CAMP');
  for (let k = 0; k < 9; k++) { const x = cx + between(-26, 26), z = cz + between(-24, -17); palm(x, z, VC); }
}

// ---- 9. Hattin ----------------------------------------------------------------------------------------------------------
CUR = 'HAT';
const VH = VIEW.HAT;
{
  const [hx, hz] = HAT;
  // the Horns of Hattin: two nested twin-peaked stacks behind the battle, stepped lighter toward the front
  for (const [dx, dz, w, h] of [[-4, -12, 30, 11], [12, -16, 24, 8.5]]) {
    const layers = [0, 1, 2, 3].map((k) => ({ pts: P2.roughen(peak(w * (1 - k * 0.08), h * (1 - k * 0.2), 0.1, k < 2), rnd), paint: hillPrint(P2.shade(C.strawB, -0.12 + k * 0.08), '#8f8a50'), d: k * 1.1, dx: (k - 1.5) * 0.9 }));
    for (const L of H.stack(hx + dx, hz + dz, layers, { yaw: faceYaw(VH, hx + dx, hz + dz, 0.05), solid: 0 })) AREA.HAT.push(L);
  }
  // the Crusader knot in the middle: knights round their banners, the red-cross tent of their king
  tent(hx + 1, hz - 2.5, { r: 2.6, h: 1.9, roofH: 2.6, cols: [C.white, C.red], from: VH });
  const kn = [['kn1', () => knight(C.white, 'lance')], ['kn2', () => knight('#3a5a8a', 'sword')], ['kn3', () => knight('#b8352b', 'lance')]];
  for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2 + rnd() * 0.3, r = 2.8 + (k % 3) * 1.4, x = hx + Math.cos(a) * r * 1.3, z = hz + 1 + Math.sin(a) * r * 0.75; const [key, make] = kn[k % 3]; const h = figure(key, make, x, z, VH); STORY.knights.push(h); }
  for (const [dx, dz] of [[-2.2, 0.4], [2.6, 0.2], [0.4, 3.2]]) { const cb = stamp('bannerCross', () => banner(C.white, 'cross')); STORY.knightBanners.push(put(cb.pts, null, { materials: cb.m, x: hx + dx, z: hz + dz, yaw: faceYaw(VH, hx + dx, hz + dz, 0.1), scale: 1.15, sway: 0.4 })); }
  for (const [dx, dz] of [[-1.2, 1.8], [2.4, 2.2]]) { const ab = stamp('bannerAyy', () => banner(C.yellow, 'ayy')); const b = put(ab.pts, null, { materials: ab.m, x: hx + dx, z: hz + dz, yaw: faceYaw(VH, hx + dx, hz + dz, 0.1), scale: 1.3, sway: 0.4 }); STORY.knotBanners.push(b); STORY.hidden.push(b); }
  // empty water skins and jars lying by the knot (the thirst)
  for (const [dx, dz] of [[-4.5, 4.6], [5.2, 4.2]]) { const s = stamp('jar', jar); put(s.pts, null, { materials: s.m, x: hx + dx, z: hz + dz, yaw: faceYaw(VH, hx + dx, hz + dz), scale: 1.1 }); }
  // the Ayyubid ring round it: riders, spearmen and archers, yellow banners
  const ak = [['sp1', () => soldier(C.green, '#a8552c', 'spear')], ['sp2', () => soldier('#b5653a', C.green, 'spear')], ['bw1', () => soldier(C.greenB, null, 'bow')], ['sp3', () => soldier(C.green, C.terra, 'spear')], ['riderA', () => rider(C.horse, '#a8552c', C.yellow)], ['riderB', () => rider('#7a5034', C.greenB, null)]];
  for (let k = 0; k < 30; k++) { const a = (k / 30) * Math.PI * 2 + (rnd() - 0.5) * 0.12, R = 12 + (k % 2) * 1.6, x = hx + Math.cos(a) * R * 1.25, z = hz + 1 + Math.sin(a) * R * 0.72; if (z < hz - 6.5) continue; const [key, make] = ak[k % ak.length]; figure(key, make, x, z, VH); }
  for (const a of [0.2, 1.2, 1.95, 2.95, 3.4]) { const x = hx + Math.cos(a) * 16.5, z = hz + 1 + Math.sin(a) * 10; const ab = stamp('bannerAyy', () => banner(C.yellow, 'ayy')); put(ab.pts, null, { materials: ab.m, x, z, yaw: faceYaw(VH, x, z, 0.1), scale: 1.2, sway: 0.4 }); }
  figure('riderSal', () => rider(C.horseW, C.green, C.yellow), hx - 4, hz + 15.5, VH, { scale: 1.25 });
  // dry thorn shrubs and rocks on the slopes, the burnt patches' charred stumps
  for (let k = 0; k < 26; k++) { const x = hx + between(-26, 30), z = hz + between(-10, 22); const e = ((x - hx) / 17) ** 2 + ((z - hz - 1) / 10.5) ** 2; if (e < 1.25 && e > 0.55) continue; if (e < 0.45) continue; if (x > 66) continue; if (rnd() < 0.55) shrub(x, z, VH, rnd() < 0.5 ? '#a39858' : '#8f8a50', '#e0b44a'); else rock(x, z, VH, between(2, 3.4)); }
  for (const [x, z, s] of [[hx - 14, hz + 24, 2.0], [hx + 12, hz + 25, 2.2], [hx + 2, hz + 28, 1.7]]) rock(x, z, VH, 3.2 * s);
  for (const [x, z, w, h] of [[hx - 22, hz - 22, 28, 7], [hx + 4, hz - 32, 40, 9.5]]) farHills(x, z, VH, w, h, '#c8ab6c', 'HAT');
}

// ---- 10. a living world: dust, doves, smoke from fires, cloud shadows ------------------------------------------------
const FIRES_HAT = BURNS.map(([x, z]) => [x, 0.6, z]);
const FIRES_CAMP = [[CAMP[0] - 6, 0.5, CAMP[1] + 3], [CAMP[0] + 7, 0.5, CAMP[1] + 1.5], [CAMP[0] - 1, 0.5, CAMP[1] + 9]];
const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 1187, wind: [0.94, 0.34], box: { w: 40, d: 36, h: 8 } });
life.motes({ count: 40, colors: ['#f1dfb6', '#e8d2a2'], size: [0.04, 0.065], speed: [0.25, 0.5], height: [0.3, 3] });
life.flock({ size: 6, every: 9, cross: 9, height: 3.4, colors: ['#f6f1e6', '#ece4d4'] });
life.puffs({ at: [...FIRES_HAT, ...FIRES_CAMP], perEmitter: 4, life: 5, rise: 0.55, size: [0.16, 0.42], colors: ['#cbc0ac', '#b9ad98', '#d8cebb'] });
life.cloudShadows({ count: 4, alpha: 0.12 });

// ---- 11. the film: cues, camera, light, score --------------------------------------------------------------------------
const show = (h) => { h.group.visible = true; };
const FALL = new Map();
const fallTwist = (h, t, dir, amt = 1.25) => FALL.set(h, { t, yaw: h.group.rotation.y, dir, amt });
const _w = new THREE.Vector3();
const nearFirst = (list, from, spread = 1.6) => {
  H.scene.updateMatrixWorld(true);
  const ds = list.map((h) => { h.group.getWorldPosition(_w); return Math.hypot(_w.x - from[0], _w.z - from[2]); });
  const page = ds.filter((d, i) => !list[i].child), d0 = Math.min(...page), d1 = Math.max(...page);
  return list.map((h, i) => [h, Math.min(1, Math.max(0, (ds[i] - d0) / Math.max(1, d1 - d0))) * spread + (h.child ? 0.45 : 0)]);
};
const later = new Set([...STORY.hidden, ...STORY.ayyBanners]);
const parentsFirst = (key) => AREA[key].filter((h) => !later.has(h));
H.cue(0.6, () => { for (const [h, d] of nearFirst(parentsFirst('J'), VJ, 2.2)) H.fold(h, true, d); });
H.cue(CUTS[0] + 0.35, () => { for (const [h, d] of nearFirst(AREA.CAMP, VC, 1.6)) H.fold(h, true, d); });
H.cue(CUTS[1] + 0.3, () => { for (const [h, d] of nearFirst(AREA.HAT.filter((h) => !later.has(h)), VH, 1.8)) H.fold(h, true, d); });
// Hattin: the defeat -- the Crusader banners fall, then the knights fold flat, one after another
H.cue(CUTS[1] + 8.6, () => STORY.knightBanners.forEach((h, i) => { H.fold(h, false, i * 0.35); fallTwist(h, CUTS[1] + 8.6 + i * 0.35, i % 2 ? 1 : -1); }));
H.cue(CUTS[1] + 9.8, () => STORY.knights.forEach((h, i) => { const d = 0.15 * i + (i % 3) * 0.05; H.fold(h, false, d); fallTwist(h, CUTS[1] + 9.8 + d, i % 2 ? 1 : -1); }));
H.onStep((t) => { for (const [h, f] of FALL) h.group.rotation.y = f.yaw + f.dir * f.amt * ss(f.t, f.t + 0.7, t); });
H.onRestart(() => { for (const [h, f] of FALL) h.group.rotation.y = f.yaw; FALL.clear(); });
H.cue(CUTS[1] + 13.2, () => STORY.knotBanners.forEach((h, i) => { show(h); H.fold(h, true, i * 0.25); }));
// Jerusalem 1187: the army reaches the gate, the cross comes down, the yellow banners go up
H.cue(CUTS[2] + 0.5, () => STORY.gateArmy.forEach((h, i) => { show(h); H.fold(h, true, 0.12 * i); }));
H.cue(CUTS[2] + 3.4, () => { H.fold(STORY.domeCross, false); STORY.crossBanners.forEach((h, i) => { H.fold(h, false, 0.3 + i * 0.12); fallTwist(h, CUTS[2] + 3.7 + i * 0.12, i % 2 ? 1 : -1, 1.4); }); });
H.cue(CUTS[2] + 4.3, () => { STORY.domeCross.group.visible = false; });
H.onRestart(() => { STORY.domeCross.group.visible = true; });
H.cue(CUTS[2] + 5.0, () => { show(STORY.crescent); H.fold(STORY.crescent, true); STORY.ayyBanners.forEach((h, i) => { show(h); H.fold(h, true, 0.4 + i * 0.12); }); });
const hideLate = () => { for (const h of STORY.hidden) h.group.visible = false; };
hideLate(); H.onRestart(hideLate);

const check = checkContinuity(cam, { duration: DURATION, fps: 24, cuts: CUTS });
if (!check.ok) console.warn('camera path jumps', JSON.stringify(check.issues).slice(0, 400));
const BANDS = [{ band: 0.3, ramp: 0.32, blur: 16 }, { band: 0.32, ramp: 0.3, blur: 17 }, { band: 0.3, ramp: 0.3, blur: 17 }, { band: 0.4, ramp: 0.34, blur: 16 }, { band: 0.34, ramp: 0.34, blur: 15 }];
H.setCameraController((t, dt, ctx) => {
  const c = cam(t), si = SHOTS.indexOf(shotAt(t)), b = BANDS[si];
  ctx.target.set(...c.tgt); ctx.camera.position.set(...c.pos); ctx.camera.lookAt(ctx.target);
  ctx.post.o.focusBand = b.band; ctx.post.o.ramp = b.ramp; ctx.post.o.maxBlur = b.blur;
  if (si === 3) ctx.setFocus(c.tgt[0], 2.2, c.tgt[2] + 3.5);
  ctx.fitShadow(ctx.lights, ctx.target);
});
// the light: day, warming to golden as Jerusalem returns
H.onStep((t) => { const k = ss(CUTS[2] + 2, CUTS[2] + 9, t); H.mixMood('day', 'golden', k * 0.7); });
H.onStep((t, dt) => life.update(dt, H.target));
H.onRestart(() => life.reset(H.target));

// the score: a felt piano in D hijaz (D Eb F# G A Bb C), one chord per bar, a build at Hattin, D major at the end
const SCORE = (() => {
  const D2 = 38, prog = [
    [D2, 50, 54, 57], [39, 51, 55, 58], [D2, 50, 54, 57], [36, 48, 51, 55],            // 1099: D, Eb, D, Cm
    [43, 50, 55, 58], [39, 51, 55, 58], [D2, 50, 54, 57], [D2, 45, 50, 54],            // camp: Gm, Eb, D, D
    [D2, 50, 54, 57], [39, 51, 55, 58], [36, 48, 51, 55], [39, 51, 55, 58], [43, 50, 55, 58], [45, 49, 52, 57],   // Hattin: build to A
    [43, 50, 55, 59], [D2, 50, 54, 57], [43, 47, 50, 55], [45, 49, 52, 57], [D2, 50, 54, 57],                 // Jerusalem: G, D, G, A, D
    [43, 50, 55, 59], [45, 49, 52, 57], [D2, 50, 54, 57],                                                     // coda
  ];
  const mel = [[[0, 62], [2, 63]], [[0, 66], [1.5, 63]], [[0, 62]], [[0, 60], [2, 63]], [[0, 62], [2, 58]], [[0, 63], [2, 62]], [[0, 66], [2, 67]], [[0, 69]],
    [[0, 62], [1, 63], [2, 66]], [[0, 67], [2, 66]], [[0, 63], [1, 62], [2, 60]], [[0, 63], [2, 67]], [[0, 70], [2, 69]], [[0, 69], [1, 67], [2, 66], [3, 64]],
    [[0, 67], [2, 71]], [[0, 69], [2, 66]], [[0, 67], [2, 62]], [[0, 64], [2, 61]], [[0, 62], [2, 66]], [[0, 67], [2, 71]], [[0, 69], [2, 64]], [[0, 66]]];
  const r = P2.rng(583);
  const bars = prog.map((ch, i) => {
    const hard = i >= 8 && i <= 13, lhVel = hard ? 0.2 : 0.16;
    const lh = hard ? [[0, 0], [0.5, 1], [1, 2], [1.5, 3], [2, 0], [2.5, 1], [3, 2], [3.5, 3]] : [[0, 0], [0.5, 1], [1, 2], [1.5, 3], [2.5, 2], [3.5, 1]];
    return { beats: 4, bass: [[0, ch[0], hard ? 0.36 : 0.3], ...(hard ? [[2, ch[0], 0.26]] : [])],
      melody: [...lh.slice(1).map(([b, k]) => [b + (r() - 0.5) * 0.03, ch[k], lhVel * (0.9 + r() * 0.2)]), ...mel[i].map(([b, m]) => [b + 0.015 + (r() - 0.5) * 0.04, m, 0.25 * (0.75 + r() * 0.3)])] };
  });
  return { bpm: 240 / BAR, bars, gain: 0.6, wet: 0.36, reverbDuration: 2.8, startOffset: 0.05, fadeIn: 0.2, fadeOut: 2.2, seed: 1187,
    flourishes: [{ t: CUTS[2] + 5.0, notes: [62, 66, 69, 74, 78], step: 0.09, vel: 0.12 }, { t: DURATION - 4.2, notes: [50, 54, 57, 62, 66, 69], step: 0.12, vel: 0.11 }],
    bells: [{ t: CUTS[2] + 5.1, midi: 74, vel: 0.08 }, { t: DURATION - 3.6, midi: 74, vel: 0.07 }] };
})();
H.setMusicRenderer((sec, sr, from) => renderScoreOffline(SCORE, sec, { sampleRate: sr, from }));
window.__film = { CUTS, DURATION, cards: () => AREA, check };
H.start();
