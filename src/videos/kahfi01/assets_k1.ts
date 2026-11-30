// Asset loaders for the Ashabul Kahfi series: Poly Haven (CC0) textures posterised into painted palettes, sky colours
// sampled from Poly Haven HDRIs, and Poly Haven scanned models re-materialled with the painted look.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { staticFile } from "remotion";
import { twoTone } from "../ep01/shade";

const loadImg = (url: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => ok(i); i.onerror = no; i.src = url; });

/** an image -> painted texture: blurred, posterised onto the palette (dark -> light) */
export const paintImage = (img: HTMLImageElement, pal: string[], size = 512, blur = 2, tile = false) => {
  const cv = document.createElement("canvas"); cv.width = cv.height = size;
  const g = cv.getContext("2d")!;
  let im: ImageData;
  if (tile) {
    // a tiling source stays tiling: blur a 3 x 3 repeat and keep the middle tile (the old 8 px overscan crop broke the
    // wrap, and the seam showed as a straight line down the cliff above the cave mouth, at u = 0)
    const big = document.createElement("canvas"); big.width = big.height = 3 * size;
    const bg = big.getContext("2d")!;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) bg.drawImage(img, i * size, j * size, size, size);
    const bl = document.createElement("canvas"); bl.width = bl.height = 3 * size;
    const blg = bl.getContext("2d")!; blg.filter = `blur(${blur}px)`; blg.drawImage(big, 0, 0); blg.filter = "none";
    im = blg.getImageData(size, size, size, size);
  } else {
    g.filter = `blur(${blur}px)`; g.drawImage(img, -8, -8, size + 16, size + 16); g.filter = "none";
    im = g.getImageData(0, 0, size, size);
  }
  const d = im.data;
  let lo = 1, hi = 0;
  for (let i = 0; i < d.length; i += 4) { const l = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255; lo = Math.min(lo, l); hi = Math.max(hi, l); }
  const cols = pal.map((h) => new THREE.Color(h));
  for (let i = 0; i < d.length; i += 4) {
    const l = ((0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255 - lo) / Math.max(1e-3, hi - lo);
    const c = cols[Math.min(cols.length - 1, Math.floor(l * cols.length))];
    d[i] = Math.round(c.r * 255); d[i + 1] = Math.round(c.g * 255); d[i + 2] = Math.round(c.b * 255);
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
};
export const painted = async (dir: string, id: string, pal: string[], size = 512, blur = 2, tile = false) =>
  paintImage(await loadImg(staticFile(`${dir}/tex/${id}/diff.jpg`)), pal, size, blur, tile);

/** sky stops sampled from an HDRI: mean colour per elevation band (sun excluded), exposed so the horizon sits at `hor` */
export const skyFromHDR = async (dir: string, id: string, hor = 0.78) => {
  const tex = await new RGBELoader().setDataType(THREE.FloatType).loadAsync(staticFile(`${dir}/hdri/${id}.hdr`));
  const { width: W, height: H, data } = tex.image as { width: number; height: number; data: Float32Array };
  const band = (deg: number) => {
    const y = Math.round(((90 - deg) / 180) * (H - 1)), vals: number[][] = [];
    for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; vals.push([data[i], data[i + 1], data[i + 2]]); }
    const lum = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    const med = vals.map(lum).sort((a, b) => a - b)[vals.length >> 1];
    const keep = vals.filter((c) => lum(c) < med * 2.5);
    return [0, 1, 2].map((k) => keep.reduce((s, c) => s + c[k], 0) / Math.max(1, keep.length));
  };
  const stops = [1.5, 4, 9, 17, 42].map(band);
  const l0 = 0.2126 * stops[0][0] + 0.7152 * stops[0][1] + 0.0722 * stops[0][2];
  const k = new THREE.Color().setRGB(hor, hor, hor, THREE.SRGBColorSpace).r / Math.max(1e-4, l0);
  tex.dispose();
  return stops.map((c) => "#" + new THREE.Color().setRGB(Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k), THREE.LinearSRGBColorSpace).getHexString());
};

/** a Poly Haven scanned model, re-materialled: its own diffuse posterised onto `pal`, two-tone Lambert */
export const scanned = async (id: string, pal: string[], height: number) => {
  const g = await new GLTFLoader().loadAsync(staticFile(`kahfi01/models/${id}/${id}.gltf`));
  const img = await loadImg(staticFile(`kahfi01/models/${id}/textures/${id}_diff_1k.jpg`));
  const map = paintImage(img, pal, 512, 1);
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping; map.flipY = false;
  const mat = twoTone(new THREE.MeshLambertMaterial({ map }));
  const root = g.scene;
  root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.material = mat; m.castShadow = true; m.receiveShadow = true; } });
  const box = new THREE.Box3().setFromObject(root), s = height / Math.max(1e-3, box.max.y - box.min.y);
  root.scale.setScalar(s); root.position.y = -box.min.y * s;
  const wrap = new THREE.Group(); wrap.add(root);
  return wrap;
};

/** the painted diffuse of a Poly Haven scanned model, without its (heavy) mesh */
export const scanTexture = async (id: string, pal: string[]) => {
  const t = paintImage(await loadImg(staticFile(`kahfi01/models/${id}/textures/${id}_diff_1k.jpg`)), pal, 512, 1);
  return t;
};
