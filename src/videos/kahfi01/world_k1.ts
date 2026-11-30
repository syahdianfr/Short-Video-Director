// Ashabul Kahfi part 1 world: a rock massif with a cave mouth (QS 18:9-12), a misty town gate, and a small mosque at
// night for the lesson. One three.js world posed per frame from the shot list in shots_k1.ts.
// Adab (SKILL.md + SCRIPT.md): no prophet, companion or angel is depicted. The young men are seen only from behind or
// as dark seated shapes, never readable as a count. When the Prophet ﷺ is named, the frame holds sky and mountains and
// his name appears only as Arabic calligraphy (Kahfi01.tsx / HyperFrames). The dawn light in the cave is plain sunlight
// through the mouth (the sun's own shadow map), never a glow standing for anyone.
// Look sources: Poly Haven (CC0) textures, HDRI sky colours and scanned rocks; the ep01 small mosque and street lamp.
import * as THREE from "three";
import { TONE, CHAR, twoTone, untone } from "../ep01/shade";
import { NOINK } from "../ep01/ink";
import { Pool, Actor } from "../ep01/cast";
import type { Pen } from "../ep01/toon";
import { smallMosque, streetLamp, add, rnd, tileUV } from "../ep01/props";
import { drawYouthDown } from "../ep01/people";
import type { HostedWorld } from "../ep01/Stage";
import { applyCam, V3 } from "./camrig";
import { painted, skyFromHDR, scanTexture } from "./assets_k1";
import { WOOLS, drawBack, drawSeated, drawLying, drawShrub, drawDog, LYING_W, LYING_H, LYING_FLOOR, DOG_W, DOG_H, DOG_FLOOR } from "./people_k1";
import { SU } from "../ep01/cast";
import { terrainGeo, cliffGeo, mouthPatchGeo, mouthSkirtGeo, caveGeo, shadeByCave, groundY, pathAt, fbm, CAVE_DEPTH, cliffZ, caveAO } from "./terrain_k1";
import { shotAt, shotById, ShotDef, SkyId, FPS } from "./shots_k1";

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
/** cards inside the cave take the same light falloff as its rock (cards are lit like the outside world otherwise) */
const inCave = (z: number) => (z > 0.3 ? 1 : Math.max(0.16, Math.min(1, (caveAO(z, 1.4) - 0.1) / 0.9)));
/** card geometry for a lying figure: LYING_W x LYING_H design units, the floor line at the world origin */
const DOG_GEO = (() => { const g = new THREE.PlaneGeometry(DOG_W * SU, DOG_H * SU); g.translate(0, (DOG_FLOOR - DOG_H / 2) * SU, 0); return g; })();
const LYING_GEO = (() => { const g = new THREE.PlaneGeometry(LYING_W * SU, LYING_H * SU); g.translate(0, (LYING_FLOOR - LYING_H / 2) * SU, 0); return g; })();
const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

type Assets = {
  cliff: THREE.Texture; cave: THREE.Texture; trail: THREE.Texture; ground: THREE.Texture; wall: THREE.Texture; far: THREE.Texture;
  paving: THREE.Texture; boulders: THREE.Texture[]; face: THREE.Object3D | null; branches: THREE.Object3D | null; sky: Record<SkyId, string[]>;
};

const dirOf = (az: number, el: number) => {
  const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el);
  return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
};
const discTex = (moon: boolean) => {
  const S = 256, cv = document.createElement("canvas"); cv.width = cv.height = S; const g = cv.getContext("2d")!;
  const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  if (moon) { gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.36, "rgba(255,255,255,1)"); gr.addColorStop(0.4, "rgba(255,255,255,0.25)"); gr.addColorStop(1, "rgba(255,255,255,0)"); }
  else { gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.18, "rgba(255,255,255,1)"); gr.addColorStop(0.3, "rgba(255,255,255,0.3)"); gr.addColorStop(1, "rgba(255,255,255,0)"); }
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  if (moon) { g.globalCompositeOperation = "source-atop"; g.fillStyle = "rgba(150,160,190,0.35)";
    for (const [x, y, r] of [[0.44, 0.42, 0.06], [0.56, 0.55, 0.05], [0.5, 0.36, 0.035], [0.4, 0.58, 0.04]]) { g.beginPath(); g.arc(x * S, y * S, r * S, 0, 7); g.fill(); } }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
};

/** a lumpy boulder (about 5k triangles): an icosphere pushed out by noise, flattened at the base. The scanned Poly Haven
 *  boulders (290k triangles each) made every frame several seconds slower under the software renderer. */
const rockGeo = (seed: number, w: number, h: number, d: number) => {
  const g = new THREE.IcosahedronGeometry(1, 4), p = g.attributes.position as THREE.BufferAttribute, uv: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)).normalize();
    const n = 0.75 + 0.45 * fbm(v.x * 1.7 + seed, v.y * 1.7 + v.z * 1.3 + seed * 0.37) + 0.08 * fbm(v.x * 6 + seed, v.z * 6 - v.y * 2);
    const y = v.y < -0.2 ? -0.2 - (v.y + 0.2) * 0.15 : v.y;
    p.setXYZ(i, v.x * n * w, (y + 0.2) * n * h, v.z * n * d);
    uv.push(0.5 + Math.atan2(v.z, v.x) / (2 * Math.PI), 0.5 + v.y * 0.5);
  }
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
};

class K1World {
  root = new THREE.Group();
  private range = new THREE.Group(); private gate = new THREE.Group(); private town = new THREE.Group(); private growth = new THREE.Group();
  private detail = new THREE.Group(); private farSunk!: THREE.Mesh; private farWide!: THREE.Mesh;
  private sun = new THREE.DirectionalLight("#fff1d8", 3);
  private hemi = new THREE.HemisphereLight("#cfe6ff", "#8a6a50", 0.5);
  private skyMat: THREE.ShaderMaterial; private sky: THREE.Mesh; private stars: THREE.Points; private moon: THREE.Mesh; private sunDisc: THREE.Mesh;
  private fog = new THREE.Fog("#e2d6c2", 60, 900);
  private pool = new Pool(); private actors: Actor[] = [];
  private grow: { x: number; y: number; z: number; k: number; s: number; seed: number }[] = [];
  private lyers: Actor[] = [];
  private dog: Actor | null = null;
  private rockCol = new THREE.Color(1, 1, 1);
  private caveTint = new THREE.Color(1, 1, 1); private caveFloor = new THREE.Color(1, 1, 1);
  private mist: THREE.Mesh[] = [];
  private town$: { mosque?: ReturnType<typeof smallMosque>; lamps?: ReturnType<typeof streetLamp>[] } = {};

  constructor(private A: Assets) {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el)); gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(5000, 48, 24), this.skyMat);
    this.sky.renderOrder = -2; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    // stars: fixed pattern on the sky dome (they follow the camera with the dome)
    const N = 2600, sp = new Float32Array(N * 3), sc = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const u = rnd(i + 1), v = rnd(i + 900), th = 2 * Math.PI * u, y = 0.02 + 0.98 * Math.sqrt(v), r = Math.sqrt(1 - y * y);
      sp.set([Math.cos(th) * r * 4600, y * 4600, Math.sin(th) * r * 4600], i * 3);
      const b = 0.35 + 0.65 * rnd(i + 77) ** 3, warm = rnd(i + 55);
      sc.set([b * (0.85 + 0.15 * warm), b * 0.92, b * (1.05 - 0.15 * warm)], i * 3);
    }
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(sp, 3)); sg.setAttribute("color", new THREE.BufferAttribute(sc, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 3.4, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, fog: false }));
    this.stars.renderOrder = -1; this.stars.frustumCulled = false; this.stars.layers.set(NOINK);
    const disc = (moon: boolean, size: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: discTex(moon), transparent: true, depthWrite: false, fog: false })); m.renderOrder = -1; m.frustumCulled = false; m.layers.set(NOINK); return m; };
    this.moon = disc(true, 260); this.sunDisc = disc(false, 420);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);   // 4096 cost seconds a frame under SwiftShader
    R.add(this.sky, this.stars, this.moon, this.sunDisc, this.sun, this.sun.target, this.hemi, this.range, this.gate, this.town);
    this.buildRange(); this.buildGate(); this.buildTown();
    // (no dust motes: lit specks in the dark cave read as stars, and particles read as a template)
  }

  // ---------------- places ----------------
  private buildRange() {
    const G = this.range, A = this.A, lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
    const D = this.detail; G.add(D);
    const near = terrainGeo(200, 250, true); tileUV(near, 200 / 18, 200 / 18);
    add(D, near, lam({ map: A.ground }));
    // the far terrain shares the near one's material and texel scale, so the 200 m near box never reads as a patch
    const far = terrainGeo(7000, 200, false); tileUV(far, 7000 / 18, 7000 / 18);
    this.farSunk = add(G, far, lam({ map: A.ground }), false);
    // wide shots (the time-lapse orbit) see the whole range from ~450 m: there the fine near box and its cliff read as a
    // patterned patch, so they swap to one coarse terrain at true height (no near box, no cliff). Its rock terms are
    // unstretched and its shading normals lean by a slow noise (terrainGeo TILT, ISO): the orbit passes low over the
    // plateau, where the north-south rock bands put ruler-straight light/shade edges across the foreground
    const wide = terrainGeo(5200, 600, false, 0, 1, true); tileUV(wide, 5200 / 18, 5200 / 18);
    this.farWide = add(G, wide, lam({ map: A.ground }), false); this.farWide.visible = false;
    const cliffM = lam({ map: A.cliff }); add(D, cliffGeo(), cliffM); add(D, mouthPatchGeo(), cliffM); add(D, mouthSkirtGeo(), cliffM, false);
    // the inside of the rock: albedo darkened with depth (caveAO) and almost no shade lift, so it reads as a dark cave
    // unlit and neutral: lit rock (two-tone) inside the cave fell into the tone map's toe and came out saturated navy or
    // maroon. The vertex colours are the light from the mouth (caveAO); `caveTint` is set per shot (night is darker).
    const caveM = (o: THREE.MeshBasicMaterialParameters) => { const m = new THREE.MeshBasicMaterial({ ...o, color: this.caveTint }); m.color = this.caveTint; return m; };
    const cave = add(D, caveGeo(), caveM({ map: A.cave, side: THREE.DoubleSide, vertexColors: true }));
    cave.receiveShadow = true;
    const stop = new THREE.PlaneGeometry(4, 3); stop.translate(0, 1.2, -CAVE_DEPTH - 0.6);
    add(D, stop, new THREE.MeshBasicMaterial({ color: "#050304" }), false);
    const floor = new THREE.PlaneGeometry(9, CAVE_DEPTH + 0.3, 6, 40); floor.rotateX(-Math.PI / 2); floor.translate(0, 0.012, -CAVE_DEPTH / 2 + 0.05); tileUV(floor, 3, 4.5);
    const floorM = new THREE.MeshBasicMaterial({ map: A.trail, vertexColors: true }); floorM.color = this.caveFloor;
    add(D, shadeByCave(floor), floorM, false);
    // (no path ribbon: at grazing angles it read as a floating plank; the walkers and the boulders show the way)
    // scanned boulders along the path (they also hide part of the group: the count is never readable)
    const spots: [number, number, number, number, number][] = [[3.6, 27.5, 2.6, 0.4, 0], [8.6, 33, 3.4, 2.1, 1], [-2.4, 18.5, 2.2, 1.2, 0], [5.4, 16.2, 1.6, 3.0, 1], [-4.2, 6.5, 2.8, 0.7, 0], [3.8, 4.4, 1.9, 2.4, 1]];
    const rockM = A.boulders.map((map) => { const m = lam({ map }); m.color = this.rockCol; return m; });
    spots.forEach(([x, z, h, yaw, k], i) => {
      const m = new THREE.Mesh(rockGeo(i * 3.1 + 1, h * 0.62, h * 0.62, h * 0.5), rockM[k % rockM.length]);
      m.position.set(x, groundY(x, z) - 0.25, z); m.rotation.y = yaw; m.castShadow = true; m.receiveShadow = true; D.add(m);
    });
    // two big rock shoulders flanking the cliff foot
    for (const [x, z, s, yaw] of [[-15, -0.5, 7, 0.2], [16, -0.6, 6, -0.3]] as [number, number, number, number][]) {
      const m = new THREE.Mesh(rockGeo(x, s * 0.8, s * 0.7, s * 0.55), rockM[0]); m.position.set(x, groundY(x, z + 5) - 1.2, z); m.rotation.y = yaw; m.castShadow = true; m.receiveShadow = true; D.add(m);
    }
    // growth round the mouth over the years (time-lapse): shrub cards at the cliff foot and on ledges by the opening
    for (let i = 0; i < 11; i++) {
      const side = i % 2 ? 1 : -1, ledge = i >= 7;
      const x = ledge ? side * (0.6 + 1.6 * rnd(i + 3)) + 0.2 : side * (1.7 + 2.8 * rnd(i + 3)), y = ledge ? 2.7 + 0.9 * rnd(i + 9) : 0;
      const z = ledge ? cliffZ(x, y) + 0.2 : 0.35 + 0.9 * rnd(i + 5);
      this.grow.push({ x, y: ledge ? y : groundY(x, z) - 0.05, z, k: 0.12 + 0.6 * rnd(i + 60), s: ledge ? 0.42 + 0.2 * rnd(i) : 0.55 + 0.4 * rnd(i + 1), seed: i * 13 + 5 });
    }
    // low mist cards in the valley (night / dawn)
    const mt = (() => { const cv = document.createElement("canvas"); cv.width = 256; cv.height = 64; const g = cv.getContext("2d")!; const gr = g.createRadialGradient(128, 32, 4, 128, 32, 128); gr.addColorStop(0, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 64); return new THREE.CanvasTexture(cv); })();
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(260, 46), new THREE.MeshBasicMaterial({ map: mt, transparent: true, depthWrite: false, opacity: 0.0, color: "#cfd6e6" }));
      const x = -200 + 400 * rnd(i + 3), z = 90 + 240 * rnd(i + 8); m.position.set(x, groundY(x, z) + 8 + 6 * rnd(i), z); m.layers.set(NOINK); m.renderOrder = 4;
      this.mist.push(m); G.add(m);
    }
  }
  private buildGate() {
    const G = this.gate, A = this.A, lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
    const gg = new THREE.PlaneGeometry(400, 400, 60, 60); gg.rotateX(-Math.PI / 2);
    const p = gg.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setY(i, 0.25 * (fbm(p.getX(i) * 0.2, p.getZ(i) * 0.2) - 0.5) - 0.02);
    gg.computeVertexNormals(); tileUV(gg, 400 / 14, 400 / 14); add(G, gg, lam({ map: A.ground }), false);
    const stone = lam({ map: A.wall });
    const box = (w: number, h: number, d: number, x: number, y: number, z: number) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); tileUV(g, w / 3, h / 3); add(G, g, stone); };
    // a plain town wall with a lintel gate and two square towers: no columns, no period-specific ornament
    const Z = -30, WH = 7, GW = 3.6, GH = 5.2;
    box(40, WH, 2.4, -20 - GW / 2, 0, Z); box(40, WH, 2.4, 20 + GW / 2, 0, Z);
    box(GW + 0.4, WH - GH, 2.6, 0, GH, Z); box(GW + 1.6, 0.6, 2.8, 0, GH - 0.3, Z + 0.1);
    for (const x of [-GW / 2 - 2.6, GW / 2 + 2.6]) box(4.6, WH + 3.2, 4.6, x, 0, Z + 0.6);
    const door = new THREE.PlaneGeometry(GW, GH); door.translate(0, GH / 2, Z - 0.6); add(G, door, lam({ color: "#6a4a30" }), false);
    for (let i = 0; i < 6; i++) { const pl = new THREE.BoxGeometry(0.06, GH - 0.2, 0.08); pl.translate(-GW / 2 + 0.3 + i * 0.6, GH / 2, Z - 0.55); add(G, pl, lam({ color: "#3e2a1c" }), false); }
    for (const y of [1.2, GH - 1.1]) { const bar = new THREE.BoxGeometry(GW - 0.2, 0.16, 0.1); bar.translate(0, y, Z - 0.52); add(G, bar, lam({ color: "#4a3322" }), false); }
    // plain flat tops (crenellations read as a European castle): a low coping course only
    box(84 + GW, 0.35, 2.7, 0, WH, Z);
    for (const tx of [-GW / 2 - 2.6, GW / 2 + 2.6]) box(4.9, 0.35, 4.9, tx, WH + 3.2, Z + 0.6);
    for (let i = 0; i < 9; i++) { const w = 5 + 4 * rnd(i + 2), h = 4 + 5 * rnd(i + 5), x = -26 + 52 * rnd(i + 9); box(w, h, 6, x, 0, Z - 9 - 10 * rnd(i + 4)); }
  }
  private buildTown() {
    const C = this.town, lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
    const g = new THREE.PlaneGeometry(600, 600); g.rotateX(-Math.PI / 2); tileUV(g, 600 / 4, 600 / 4); add(C, g, lam({ map: this.A.paving }), false);
    const sm = smallMosque(); sm.g.position.set(0, 0, -16); C.add(sm.g);
    for (let i = 0; i < 3; i++) { const sg = new THREE.BoxGeometry(9 - i * 0.6, 0.18, 0.5); sg.translate(0, 0.09 + i * 0.18, -8.6 - i * 0.5); add(C, sg, lam({ color: "#cfc6b8" })); }
    const lamps = [[-5, -6], [5, -6], [-5, 4]].map(([x, z]) => { const l = streetLamp(); l.g.position.set(x, 0, z); l.g.rotation.y = x < 0 ? 0 : Math.PI; C.add(l.g); return l; });
    this.town$ = { mosque: sm, lamps };
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }

  /** camera only, at a (fractional) frame: the shutter samples this */
  poseCam(f: number, cam: THREE.PerspectiveCamera, shotId?: number) {
    const s = shotId ? shotById(shotId) : shotAt(f);
    applyCam(cam, s.cam(f));
  }

  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, shotId?: number) {
    const s: ShotDef = shotId ? shotById(shotId) : shotAt(f), t = f / FPS, u = clamp01((f - s.a) / Math.max(1, s.b - s.a));
    this.poseCam(f, cam, s.id); cam.layers.enable(NOINK);
    this.range.visible = s.place === "range"; this.gate.visible = s.place === "gate"; this.town.visible = s.place === "town";
    this.detail.visible = !s.wide; this.farSunk.visible = !s.wide; this.farWide.visible = !!s.wide;
    const env = s.env(f, u);
    const L = env.light;
    // ---- sun / moon / stars ----
    const sunDir = dirOf(env.sunAz, env.sunEl), focus = new THREE.Vector3(...(s.shadowAt ?? [0, 0, 0]));
    const Rr = s.shadowR ?? 40;
    // wide shots: the shadow box covers the whole view (its edge drew a straight line across the range otherwise)
    const sDist = s.wide ? 2400 : 400;
    this.sun.position.copy(focus).addScaledVector(sunDir, sDist); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera; sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 100; sc.far = s.wide ? 5200 : 900; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * Math.min(Rr / 12, 20);
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(0.02, 0.015, 0); TONE.uSat.value = env.sat ?? 1.04;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // sky: a blend of two HDRI palettes
    const pa = this.A.sky[env.skyA], pb = this.A.sky[env.skyB ?? env.skyA], su = this.skyMat.uniforms, tmp = new THREE.Color();
    const sg = env.skyGain ?? [1, 1, 1], gained = (hex: string) => (sg.every((v) => v === 1) ? hex : "#" + new THREE.Color(hex).multiply(new THREE.Color(...sg)).getHexString());
    for (let i = 0; i < 5; i++) { untone(gained(pa[i]), su["c" + i].value); untone(gained(pb[i]), tmp); (su["c" + i].value as THREE.Color).lerp(tmp, env.skyU ?? 0); }
    su.e.value.set(...[3, 8, 16, 40].map((d) => THREE.MathUtils.degToRad(d)) as [number, number, number, number]);
    for (const o of [this.sky, this.stars]) o.position.copy(cam.position);
    (this.stars.material as THREE.PointsMaterial).opacity = env.stars;
    this.stars.visible = env.stars > 0.01;
    const place = (m: THREE.Mesh, az: number, el: number, k: number, col: THREE.ColorRepresentation, gain: number) => {
      m.visible = k > 0.01; if (!m.visible) return;
      m.position.copy(cam.position).addScaledVector(dirOf(az, el), 4300); m.lookAt(cam.position);
      const mm = m.material as THREE.MeshBasicMaterial; mm.color.set(col).multiplyScalar(gain); mm.opacity = k;
    };
    place(this.moon, env.moonAz ?? 0, env.moonEl ?? -10, env.moon ?? 0, "#e8ecff", 1.6);
    place(this.sunDisc, env.sunAz, env.sunEl, env.sunDisc ?? 0, L.sunCol, env.sunGain ?? 2.0);
    untone(env.fogCol ?? L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    // ---- valley mist ----
    for (const m of this.mist) { (m.material as THREE.MeshBasicMaterial).opacity = env.mist ?? 0; m.visible = (env.mist ?? 0) > 0.01; m.lookAt(cam.position.x, m.position.y, cam.position.z); }
    const gk = env.growth ?? 0.15, dry = Math.round((env.season ?? 0) * 3) / 3;
    this.rockCol.setScalar(env.rockK ?? 1);
    // ---- cave rock (unlit): a little light from the mouth by day, almost none at night ----
    const nightK = clamp01(1 - (env.sat ?? 1.04)) / 0.72;   // 0 by day .. 1 at full night (sat 0.28)
    this.caveTint.setRGB(lerp(1.15, 0.5, nightK), lerp(1.05, 0.52, nightK), lerp(0.98, 0.6, nightK));
    this.caveFloor.copy(this.caveTint).multiplyScalar(0.62);
    // ---- town at night ----
    if (this.town$.mosque) { const nk = s.place === "town" ? 1 : 0; this.town$.mosque.win.emissiveIntensity = nk * 0.9; this.town$.mosque.lamp.intensity = nk * 30; }
    for (const l of this.town$.lamps ?? []) { l.bulb.visible = s.place === "town"; (l.bulb.material as THREE.MeshBasicMaterial).color.setScalar(3); }
    // ---- people (2.5D cards) ----
    type P = { key: string; draw: (p: Pen) => void; x: number; y: number; z: number; sc: number; res?: number; yaw?: number };
    const people: P[] = [];
    if (s.group) {
      const G = s.group(f);
      G.forEach((m, i) => {
        const pt = pathAt(m.u), ph = Math.floor(((t * 1.6 + i * 0.37) % 1) * 8) / 8;
        const nx = pathAt(Math.min(1, m.u + 0.01)), yaw = Math.atan2(nx.x - pt.x, nx.z - pt.z) + Math.PI;
        const wv = WOOLS[i % WOOLS.length];
        const rs = (Math.sin(THREE.MathUtils.degToRad(env.sunAz) - Math.atan2(cam.position.x - pt.x, cam.position.z - pt.z)) > 0 ? 1 : -1) as 1 | -1;
        people.push({ key: `back_${i}_${m.walk ? ph : "s"}_${rs}`, draw: drawBack(wv, 40 + i * 7, m.walk ? ph : 0, m.walk ? 1 : 0, rs), x: pt.x + m.dx, y: pt.y, z: pt.z, sc: 0.8 + 0.04 * (i % 3), res: 1.5, yaw });
      });
    }
    // light side for painted shading: +1 when the sun is to the card's right as the camera sees it
    const sideOf = (x: number, z: number) => (Math.sin(THREE.MathUtils.degToRad(env.sunAz) - Math.atan2(cam.position.x - x, cam.position.z - z)) > 0 ? 1 : -1) as 1 | -1;
    if (s.seated) s.seated.forEach(([x, z, sd, lean], i) =>
      people.push({ key: `seat_${sd}_${lean}`, draw: drawSeated(WOOLS[i % WOOLS.length], sd, lean, 1), x, y: 0, z, sc: 0.85, res: 1.2 }));
    if (s.youth) people.push({ key: "youth_down", draw: drawYouthDown, x: 0, y: 0, z: -4, sc: 0.8, res: 2 });
    // shrubs: cards that swell in over the years; their dryness follows the season (quantised, so canvases are reused)
    for (const g of this.grow) {
      const v = smooth((gk - g.k) / 0.35);
      if (v > 0.02 && !s.wide) people.push({ key: `shrub_${g.seed}_${dry}`, draw: drawShrub(g.seed, dry), x: g.x, y: g.y, z: g.z, sc: g.s * v, res: 0.6 });
    }
    let ai = 0;
    for (const pp of people) {
      const a = this.actor(ai++), r = pp.res ?? 1;
      a.r = this.pool.req(pp.key, Math.round(600 * r), Math.round(1000 * r), r, pp.draw);
      a.mesh.visible = true; a.mesh.position.set(pp.x, pp.y, pp.z);
      // backs face away from the camera's side of the path, so the card is turned to the lens but stays a back
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - pp.x, cam.position.z - pp.z), 0);
      a.mesh.scale.setScalar(pp.sc); a.mesh.castShadow = L.actorShadow;
      a.mat.color.setScalar(inCave(pp.z));
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    // the sleepers (QS 18:11): wide cards lying across the cave floor, backs to the lens
    let li = 0;
    for (const [x, z, sd, flip] of s.lying ?? []) {
      while (this.lyers.length <= li) this.lyers.push(new Actor(this.root, LYING_GEO));
      const a = this.lyers[li], i = li++;
      a.r = this.pool.req(`lie_${sd}_${flip}`, Math.round(LYING_W * 0.9), Math.round(LYING_H * 0.9), 0.9, drawLying(WOOLS[i % WOOLS.length], sd, !!flip, sideOf(x, z)));
      a.mesh.visible = true; a.mesh.position.set(x, 0.01, z); a.mesh.scale.setScalar(0.72);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z), 0); a.mesh.castShadow = false;
      a.mat.color.setScalar(Math.max(0.55, inCave(z)));
    }
    for (let i = li; i < this.lyers.length; i++) this.lyers[i].mesh.visible = false;
    // their dog at the threshold, forelegs stretched out (QS 18:18), in every shot of the sleep where the mouth shows
    this.dog ??= new Actor(this.root, DOG_GEO);
    const dg = s.dog;
    this.dog.mesh.visible = !!dg;
    if (dg) {
      const [x, z, flip] = dg, a = this.dog;
      a.r = this.pool.req(`dog_${flip}_${sideOf(x, z)}`, DOG_W, DOG_H, 1, drawDog(!!flip, sideOf(x, z)));
      a.mesh.position.set(x, groundY(x, Math.max(z, 0.05)) - 0.03, z); a.mesh.scale.setScalar(0.56);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z), 0); a.mesh.castShadow = L.actorShadow;
      a.mat.color.setScalar(inCave(z));
    }
    this.pool.flush();
    for (let i = 0; i < ai; i++) this.actors[i].bind();
    for (let i = 0; i < li; i++) this.lyers[i].bind();
    if (dg) this.dog!.bind();
    return new THREE.Vector3(...s.cam(f).look);
  }
}

export const makeK1 = async (): Promise<HostedWorld> => {
  const K = "kahfi01", E = "ep01";
  const [cliff, cave, trail, ground, wall, far, paving, b2, b5, face, branches, ...skies] = await Promise.all([
    painted(K, "cliff_side", ["#86684f", "#8d6e55", "#94745a", "#9b7a60", "#a28066", "#a9876c"], 512, 7, true),   // close steps: no stripes
    painted(K, "rock_face_03", ["#2a221e", "#3a2f28", "#4a3c32", "#5a4a3d"], 512, 2),
    painted(K, "rocky_trail", ["#8a7058", "#9c8064", "#ad9070", "#bea07c"], 512, 1),
    painted(K, "dry_riverbed_rock", ["#8a6d58", "#94765f", "#9e7f66", "#a8886d"], 512, 5),
    painted(K, "stone_wall", ["#7d6a56", "#927c64", "#a68e72", "#b8a080"], 512, 1),
    painted(K, "dry_riverbed_rock", ["#8a6d58", "#94765f", "#9e7f66"], 256, 8),
    painted(E, "sandstone_blocks_05", ["#a9a296", "#bab3a7", "#c9c2b6", "#d6d0c4"], 512, 1),
    scanTexture("namaqualand_boulder_02", ["#5a3f30", "#6c4d3b", "#7e5c47", "#906b53"]),   // warm and darker than the ground:
    scanTexture("namaqualand_boulder_05", ["#563d30", "#684a3a", "#7a5a46", "#8c6952"]),   // pale grey rocks read as glass
    Promise.resolve(null), Promise.resolve(null),
    skyFromHDR(E, "goegap"), skyFromHDR(E, "klippad_sunrise_2", 0.6), skyFromHDR(E, "qwantani_dusk_2_puresky", 0.62),
    skyFromHDR(K, "qwantani_night_puresky", 0.2), skyFromHDR(K, "qwantani_moonrise_puresky", 0.4), skyFromHDR(K, "kloppenheim_02_puresky", 0.75),
  ]);
  // night: a moonlit navy, a little lighter at the horizon (the HDRI's own night stops came out neutral grey and the stars
  // vanished in them); its stops still set the horizon glow's share
  const night = ["#4a5677", "#36405f", "#252e4a", "#171f37", "#0d1328"];
  const sky: Record<SkyId, string[]> = { day: skies[0], sunrise: skies[1], dusk: skies[2], night, moonrise: skies[4], morning: skies[5],
    mist: ["#c9ccd0", "#cdd0d4", "#d2d5d9", "#d8dbdf", "#dfe2e6"] };
  const w = new K1World({ cliff, cave, trail, ground, wall, far, paving, boulders: [b2, b5], face, branches, sky });
  return {
    root: w.root,
    update: (f, cam, scene, shot) => w.update(f, cam, scene, shot),
    poseCam: (f, cam, shot) => w.poseCam(f, cam, shot),
    dof: (f, shot) => { const s = shot ? shotById(shot) : shotAt(f); const d = s.dof(f); return { cInf: d.cInf, focus: d.focus ? new THREE.Vector3(...d.focus) : undefined }; },
    grade: (f, shot) => (shot ? shotById(shot) : shotAt(f)).grade,
  };
};
export type { V3 };
