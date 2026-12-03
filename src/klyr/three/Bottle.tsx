import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { S } from '../shared';
import { useKlyrStore } from '../store';
import { FLAVORS } from '../data';
// The user's own product photos (hashed by Vite, so browsers cache them long-term).
import blueUrl from '@/assets/klyr/klyr-blue.jpg';
import redUrl from '@/assets/klyr/klyr-red.jpg';

// Silhouette still used by the particle bottle on the final platform.
export const BOTTLE_PROFILE: [number, number][] = [
[0.001, 0.06], [0.34, 0.02], [0.54, 0.06], [0.64, 0.14], [0.66, 0.4],
[0.645, 1.0], [0.61, 1.15], [0.645, 1.32], [0.66, 1.7], [0.62, 1.85],
[0.66, 1.97], [0.61, 2.1], [0.47, 2.26], [0.33, 2.35], [0.29, 2.4],
[0.29, 2.55], [0.32, 2.6], [0.32, 2.65], [0.27, 2.68]];


// Real product shots, one per flavor (same order as FLAVORS).
const PHOTOS = [blueUrl, redUrl];
const HEIGHT = 2.9;
const MAX_DIAMETER = 1.6;
const SAMPLES = 180;
const RAD_STEPS = 128;
const MAX_PX = 2048;
const PHOTO_CACHE = 'klyr-photos-v1';

type Model = {
  front: THREE.BufferGeometry;
  back: THREE.BufferGeometry;
  tex: THREE.CanvasTexture;
  wet: THREE.CanvasTexture;
  radius: Float32Array;
  height: number;
  bodyY: [number, number];
};
type Pic = {src: CanvasImageSource;width: number;height: number;alpha?: boolean;};
const CUT_CACHE = 'klyr-cutout-v1';

function loadImage(url: string): Promise<Pic | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onerror = () => resolve(null);
    img.onload = () => resolve({ src: img, width: img.naturalWidth, height: img.naturalHeight });
    img.src = url;
  });
}

/**
 * The original photos are very large. The first visit downloads one, shrinks it to 2K and stores a
 * compact WebP copy in the browser cache; every later visit loads that small copy instantly.
 */
async function getPhoto(url: string): Promise<Pic | null> {
  if (typeof caches === 'undefined' || typeof createImageBitmap === 'undefined') return loadImage(url);
  try {
    const abs = new URL(url, window.location.href);
    abs.searchParams.set('klyr2k', '1');
    const key = new Request(abs.href);
    const cache = await caches.open(PHOTO_CACHE);
    const hit = await cache.match(key);
    if (hit) {
      const bmp = await createImageBitmap(await hit.blob());
      return { src: bmp, width: bmp.width, height: bmp.height };
    }
    const res = await fetch(url);
    if (!res.ok) return loadImage(url);
    const full = await createImageBitmap(await res.blob());
    const scale = Math.min(1, MAX_PX / Math.max(full.width, full.height));
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(full.width * scale));
    cv.height = Math.max(1, Math.round(full.height * scale));
    const ctx = cv.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(full, 0, 0, cv.width, cv.height);
    full.close();
    cv.toBlob(
      (b) => {
        if (b) cache.put(key, new Response(b, { headers: { 'Content-Type': b.type } })).catch(() => undefined);
      },
      'image/webp',
      0.92
    );
    return { src: cv, width: cv.width, height: cv.height };
  } catch {
    return loadImage(url);
  }
}

// ---- AI cut-out: removes the photo background entirely so only the bottle remains ----
let worker: Worker | null = null;
let seq = 0;
const pending = new Map<number, (b: Blob | null) => void>();
function aiCutout(blob: Blob): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      if (!worker) {
        worker = new Worker(new URL('./cutout.worker.ts', import.meta.url), { type: 'module' });
        worker.onmessage = (e: MessageEvent<{id: number;blob?: Blob;error?: string;}>) => {
          const cb = pending.get(e.data.id);
          pending.delete(e.data.id);
          cb?.(e.data.blob ?? null);
        };
        worker.onerror = () => {
          pending.forEach((cb) => cb(null));
          pending.clear();
          worker?.terminate();
          worker = null;
        };
      }
      const id = ++seq;
      const timer = setTimeout(() => {
        if (pending.delete(id)) resolve(null);
      }, 120000);
      pending.set(id, (b) => {
        clearTimeout(timer);
        resolve(b);
      });
      worker.postMessage({ id, blob });
    } catch {
      resolve(null);
    }
  });
}

function toBlob(cv: HTMLCanvasElement, type: string, q?: number): Promise<Blob | null> {
  return new Promise((r) => cv.toBlob(r, type, q));
}

/** Bottle-only image (transparent background). Done once per browser, then served from cache instantly. */
async function getCutout(url: string): Promise<Pic | null> {
  const hasCache = typeof caches !== 'undefined' && typeof createImageBitmap !== 'undefined';
  let key: Request | null = null;
  let cache: Cache | null = null;
  if (hasCache) {
    try {
      const abs = new URL(url, window.location.href);
      abs.searchParams.set('klyrcut', '1');
      key = new Request(abs.href);
      cache = await caches.open(CUT_CACHE);
      const hit = await cache.match(key);
      if (hit) {
        const bmp = await createImageBitmap(await hit.blob());
        return { src: bmp, width: bmp.width, height: bmp.height, alpha: true };
      }
    } catch {
      cache = null;
    }
  }
  const photo = await getPhoto(url);
  if (!photo) return null;
  try {
    const cv = document.createElement('canvas');
    cv.width = photo.width;
    cv.height = photo.height;
    cv.getContext('2d')!.drawImage(photo.src, 0, 0);
    const input = await toBlob(cv, 'image/jpeg', 0.95);
    const cut = input ? await aiCutout(input) : null;
    if (!cut) return photo; // AI unavailable: fall back to colour keying
    const bmp = await createImageBitmap(cut);
    if (cache && key) {
      const sc = document.createElement('canvas');
      sc.width = bmp.width;
      sc.height = bmp.height;
      sc.getContext('2d')!.drawImage(bmp, 0, 0);
      const small = (await toBlob(sc, 'image/webp', 0.92)) || cut;
      cache.put(key, new Response(small, { headers: { 'Content-Type': small.type } })).catch(() => undefined);
    }
    return { src: bmp, width: bmp.width, height: bmp.height, alpha: true };
  } catch {
    return photo;
  }
}

function rng(seed: number) {
  return () => (seed = seed * 16807 % 2147483647) / 2147483647;
}

/**
 * Turns a product photo into a real 3D bottle:
 * 1. keys out the plain studio background and crops to the bottle only,
 * 2. measures the bottle's width on every row to build a turned (lathe) silhouette,
 * 3. wraps the photo onto that surface — the back half re-uses the label un-mirrored so it reads correctly while spinning.
 */
async function buildModel(url: string, maxAniso: number): Promise<Model | null> {
  const img = await cutoutOnce(url);
  if (!img) return null;
  const scale = Math.min(1, MAX_PX / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img.src, 0, 0, w, h);
  const px = ctx.getImageData(0, 0, w, h).data;
  const bgMask = new Uint8Array(w * h);

  if (img.alpha) {
    // AI mask: anything not solidly bottle is background
    for (let k = 0; k < w * h; k++) bgMask[k] = px[k * 4 + 3] < 160 ? 1 : 0;
  } else {
    keyBackground(px, w, h, bgMask);
  }
  return finishModel(px, w, h, bgMask, maxAniso);
}

/** Fallback when the AI cut-out is unavailable: flood-fills the plain studio backdrop from the edges. */
function keyBackground(px: Uint8ClampedArray, w: number, h: number, bgMask: Uint8Array) {
  // studio background colour from the four corners
  let br = 0,bg = 0,bb = 0,n = 0;
  const patch = Math.max(4, Math.round(Math.min(w, h) * 0.02));
  for (const [cx, cy] of [[0, 0], [w - patch, 0], [0, h - patch], [w - patch, h - patch]]) {
    for (let y = cy; y < cy + patch; y++) for (let x = cx; x < cx + patch; x++) {
      const i = (y * w + x) * 4;
      br += px[i];bg += px[i + 1];bb += px[i + 2];n++;
    }
  }
  br /= n;bg /= n;bb /= n;
  const dist = (k: number) => Math.hypot(px[k * 4] - br, px[k * 4 + 1] - bg, px[k * 4 + 2] - bb);

  const TOL = 46;
  const stack: number[] = [];
  const push = (x: number, y: number) => {
    const k = y * w + x;
    if (bgMask[k] || dist(k) > TOL) return;
    bgMask[k] = 1;
    stack.push(k);
  };
  for (let x = 0; x < w; x++) {push(x, 0);push(x, h - 1);}
  for (let y = 0; y < h; y++) {push(0, y);push(w - 1, y);}
  while (stack.length) {
    const k = stack.pop()!;
    const x = k % w;
    const y = (k - x) / w;
    if (x > 0) push(x - 1, y);
    if (x < w - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < h - 1) push(x, y + 1);
  }
}

function finishModel(px: Uint8ClampedArray, w: number, h: number, bgMask: Uint8Array, maxAniso: number): Model | null {
  // foreground, eroded by 1px to drop the anti-aliased background halo
  const fg = new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const k = y * w + x;
    fg[k] = !bgMask[k] && !bgMask[k - 1] && !bgMask[k + 1] && !bgMask[k - w] && !bgMask[k + w] ? 1 : 0;
  }

  // per-row extent: longest solid run (ignores specks / floor reflections)
  const left = new Float32Array(h).fill(-1);
  const right = new Float32Array(h).fill(-1);
  for (let y = 0; y < h; y++) {
    let bestL = -1,bestR = -1,runL = -1;
    for (let x = 0; x <= w; x++) {
      const on = x < w && fg[y * w + x];
      if (on && runL < 0) runL = x;
      if (!on && runL >= 0) {
        if (x - 1 - runL > bestR - bestL) {bestL = runL;bestR = x - 1;}
        runL = -1;
      }
    }
    if (bestL >= 0 && bestR - bestL > 2) {left[y] = bestL;right[y] = bestR;}
  }
  let peak = 0;
  for (let y = 0; y < h; y++) if (left[y] >= 0) peak = Math.max(peak, right[y] - left[y]);
  let y0 = -1,y1 = -1;
  for (let y = 0; y < h; y++) if (left[y] >= 0 && right[y] - left[y] > peak * 0.12) {if (y0 < 0) y0 = y;y1 = y;}
  if (y0 < 0 || y1 - y0 < 20) return null;
  const rows = y1 - y0 + 1;
  if (peak / rows > 0.9) return null; // not bottle-shaped

  // ---- crop to the bottle only; everything outside it becomes transparent ----
  let bx0 = w,bx1 = 0;
  for (let y = y0; y <= y1; y++) if (left[y] >= 0) {bx0 = Math.min(bx0, left[y]);bx1 = Math.max(bx1, right[y]);}
  const ox = Math.max(0, bx0 - 2);
  const oy = Math.max(0, y0 - 2);
  const cw = Math.min(w, bx1 + 3) - ox;
  const ch = Math.min(h, y1 + 3) - oy;
  const crop = document.createElement('canvas');
  crop.width = cw;
  crop.height = ch;
  const cctx = crop.getContext('2d')!;
  const out = cctx.createImageData(cw, ch);
  const op = out.data;
  for (let y = 0; y < ch; y++) {
    const sy = y + oy;
    for (let x = 0; x < cw; x++) {
      const sx = x + ox;
      const si = (sy * w + sx) * 4;
      const di = (y * cw + x) * 4;
      op[di] = px[si];op[di + 1] = px[si + 1];op[di + 2] = px[si + 2];
      op[di + 3] = left[sy] >= 0 && sx >= left[sy] && sx <= right[sy] ? 255 : 0;
    }
  }
  // bleed edge colours outward so no background tint shows at the silhouette
  for (let pass = 0; pass < 4; pass++) {
    const a = new Uint8Array(cw * ch);
    for (let k = 0; k < a.length; k++) a[k] = op[k * 4 + 3];
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const k = y * cw + x;
      if (a[k]) continue;
      for (const q of [x > 0 ? k - 1 : -1, x < cw - 1 ? k + 1 : -1, y > 0 ? k - cw : -1, y < ch - 1 ? k + cw : -1]) {
        if (q >= 0 && a[q]) {
          op[k * 4] = op[q * 4];op[k * 4 + 1] = op[q * 4 + 1];op[k * 4 + 2] = op[q * 4 + 2];op[k * 4 + 3] = 1;
          break;
        }
      }
    }
  }
  for (let k = 0; k < cw * ch; k++) if (op[k * 4 + 3] < 255) op[k * 4 + 3] = 0;
  cctx.putImageData(out, 0, 0);

  // ---- profile ----
  let unit = HEIGHT / rows; // world units per pixel
  if (peak * unit > MAX_DIAMETER) unit = MAX_DIAMETER / peak;
  const totalH = rows * unit;
  const half: number[] = [];
  const ctr: number[] = [];
  let lastL = left[y0],lastR = right[y0];
  for (let s = 0; s < SAMPLES; s++) {
    const t = s / (SAMPLES - 1); // 0 = bottom
    const row = Math.round(y1 - t * (rows - 1));
    if (left[row] >= 0) {lastL = left[row];lastR = right[row];}
    half.push((lastR - lastL) / 2);
    ctr.push((lastR + lastL) / 2);
  }
  // median-then-mean smoothing keeps crisp cap edges but removes jaggies
  const med = half.map((_, i) => {
    const win: number[] = [];
    for (let d = -2; d <= 2; d++) win.push(half[Math.min(SAMPLES - 1, Math.max(0, i + d))]);
    return win.sort((a, b) => a - b)[2];
  });
  const sm = med.map((_, i) => {
    let a = 0,m = 0;
    for (let d = -1; d <= 1; d++) {
      const j = i + d;
      if (j >= 0 && j < SAMPLES) {a += med[j];m++;}
    }
    return a / m;
  });
  // a perfectly straight centre line keeps the label from wobbling while it spins
  const ctrAvg = ctr.reduce((a, b) => a + b, 0) / ctr.length;

  const pts: THREE.Vector2[] = [new THREE.Vector2(0.001, 0)];
  for (let s = 0; s < SAMPLES; s++) pts.push(new THREE.Vector2(Math.max(0.004, sm[s] * unit), s / (SAMPLES - 1) * totalH));
  pts.push(new THREE.Vector2(0.001, totalH));

  const SEG = S.isMobile ? 56 : 80;
  const makeHalf = (backSide: boolean) => {
    const geo = new THREE.LatheGeometry(pts, SEG, backSide ? Math.PI / 2 : -Math.PI / 2, Math.PI);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const x = backSide ? -pos.getX(i) : pos.getX(i);
      const y = pos.getY(i);
      const u = (ctrAvg - ox + x / unit * 0.965) / cw;
      const rowPx = y1 - y / totalH * (rows - 1) - oy;
      uv.setXY(i, THREE.MathUtils.clamp(u, 0, 1), 1 - THREE.MathUtils.clamp(rowPx / (ch - 1), 0, 1));
    }
    uv.needsUpdate = true;
    return geo;
  };

  // radius lookup + the straight-walled body zone (for condensation)
  const radius = new Float32Array(RAD_STEPS);
  for (let i = 0; i < RAD_STEPS; i++) radius[i] = sm[Math.round(i / (RAD_STEPS - 1) * (SAMPLES - 1))] * unit;
  let maxR = 0;
  for (let i = 0; i < RAD_STEPS; i++) maxR = Math.max(maxR, radius[i]);
  let b0 = -1,b1 = -1;
  for (let i = 0; i < RAD_STEPS; i++) if (radius[i] > maxR * 0.88) {if (b0 < 0) b0 = i;b1 = i;}
  const bodyY: [number, number] = [
  (Math.max(b0, 0) / (RAD_STEPS - 1) + 0.03) * totalH,
  (Math.max(b1, 0) / (RAD_STEPS - 1) - 0.02) * totalH];


  // ---- wet finish: glossy micro-condensation specks on the body (roughness map) ----
  const wc = document.createElement('canvas');
  wc.width = Math.max(1, Math.round(cw / 2));
  wc.height = Math.max(1, Math.round(ch / 2));
  const wctx = wc.getContext('2d')!;
  wctx.fillStyle = 'rgb(255,92,0)'; // satin base
  wctx.fillRect(0, 0, wc.width, wc.height);
  const r = rng(91);
  const yTop = y1 - bodyY[1] / totalH * (rows - 1) - oy;
  const yBot = y1 - bodyY[0] / totalH * (rows - 1) - oy;
  const specks = Math.max(0, Math.round(cw * (yBot - yTop) / 520));
  for (let i = 0; i < specks; i++) {
    const y = yTop + r() * (yBot - yTop);
    const sy = Math.round(y + oy);
    if (sy < 0 || sy >= h || left[sy] < 0) continue;
    const x = left[sy] - ox + r() * (right[sy] - left[sy]);
    const rad = 0.7 + r() * r() * 3.6;
    cctx.fillStyle = `rgba(255,255,255,${0.05 + r() * 0.08})`;
    cctx.beginPath();
    cctx.arc(x, y, rad, 0, Math.PI * 2);
    cctx.fill();
    wctx.fillStyle = 'rgb(255,16,0)';
    wctx.beginPath();
    wctx.arc(x / 2, y / 2, Math.max(0.6, rad / 2 + 0.3), 0, Math.PI * 2);
    wctx.fill();
  }

  const tex = new THREE.CanvasTexture(crop);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  const wet = new THREE.CanvasTexture(wc);
  wet.anisotropy = Math.min(4, maxAniso);

  return { front: makeHalf(false), back: makeHalf(true), tex, wet, radius, height: totalH, bodyY };
}

// one shared download + cut-out per photo, so an early preload is reused by the 3D build
const cutoutCache = new Map<string, Promise<Pic | null>>();
function cutoutOnce(url: string) {
  let p = cutoutCache.get(url);
  if (!p) {
    p = getCutout(url).catch(() => null);
    cutoutCache.set(url, p);
  }
  return p;
}

/**
 * Starts downloading and cutting out the bottle photos as soon as the app boots, before the 3D canvas
 * has mounted. Current flavor first, the other one right after. Cached copies resolve instantly.
 */
export function preloadBottle(first = 0) {
  if (typeof window === 'undefined') return;
  const other = first === 0 ? 1 : 0;
  cutoutOnce(PHOTOS[first]).then(() => cutoutOnce(PHOTOS[other]));
}

// cache built models so revisiting a flavor never rebuilds them
const modelCache = new Map<number, Promise<Model | null>>();
function getModel(i: number, aniso: number) {
  let p = modelCache.get(i);
  if (!p) {
    p = buildModel(PHOTOS[i], aniso);
    modelCache.set(i, p);
  }
  return p;
}

// cinematic rim light baked into the bottle material only (no extra scene lights to pay for)
type RimUniforms = {uRim: {value: number;};uRimA: {value: THREE.Color;};uRimB: {value: THREE.Color;};};
function addRim(mat: THREE.MeshPhysicalMaterial, u: RimUniforms) {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.fragmentShader = shader.fragmentShader.
    replace('#include <common>', '#include <common>\nuniform float uRim;\nuniform vec3 uRimA;\nuniform vec3 uRimB;').
    replace(
      '#include <opaque_fragment>',
      `{
          vec3 vd = normalize(vViewPosition);
          float fres = pow(1.0 - clamp(abs(dot(normal, vd)), 0.0, 1.0), 3.0);
          vec3 rim = uRimA * smoothstep(-0.1, 0.7, -normal.x) + uRimB * smoothstep(-0.1, 0.7, normal.x);
          outgoingLight += rim * fres * uRim * 0.45;
        }
        #include <opaque_fragment>`
    );
  };
  mat.customProgramCacheKey = () => 'klyr-photo-rim';
}

function makeShadowTexture() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const ctx = cv.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(0,0,0,0.85)');
  g.addColorStop(0.35, 'rgba(0,0,0,0.55)');
  g.addColorStop(0.7, 'rgba(0,0,0,0.15)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(cv);
}

const dropGeo = new THREE.SphereGeometry(1, 12, 8);

function buildDrops(model: Model, mat: THREE.Material) {
  const n = S.isMobile ? 130 : 220;
  const mesh = new THREE.InstancedMesh(dropGeo, mat, n);
  const r = rng(1337);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const yAxis = new THREE.Vector3(0, 1, 0);
  const [ya, yb] = model.bodyY;
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2;
    const trail = i < 9;
    const y = ya + r() * Math.max(0, yb - ya);
    const idx = Math.round(y / model.height * (RAD_STEPS - 1));
    const rad = model.radius[Math.min(RAD_STEPS - 1, Math.max(0, idx))];
    const sz = trail ? 0.011 + r() * 0.006 : 0.005 + r() * r() * 0.022;
    const sy = trail ? sz * (6 + r() * 6) : sz * (1.05 + r() * 0.35);
    q.setFromAxisAngle(yAxis, a);
    m.compose(new THREE.Vector3(Math.sin(a) * (rad + sz * 0.12), y, Math.cos(a) * (rad + sz * 0.12)), q, new THREE.Vector3(sz, sy, sz * 0.42));
    mesh.setMatrixAt(i, m);
  }
  return mesh;
}

/** The real KLYR bottle, built in 3D from the user's product photos and upgraded with premium finishing. */
export function Bottle() {
  const { gl } = useThree();
  const group = useRef<THREE.Group>(null);
  const floater = useRef<THREE.Group>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const flavor = useKlyrStore((st) => st.flavor);
  const [models, setModels] = useState<(Model | null)[]>([null, null]);
  const yaw = useRef<number | null>(null);
  const pop = useRef(0.9);
  const lastFlavor = useRef(flavor);

  const rimU = useMemo<RimUniforms>(
    () => ({ uRim: { value: 0 }, uRimA: { value: new THREE.Color('#FFD9AE') }, uRimB: { value: new THREE.Color(FLAVORS[0].accent) } }),
    []
  );
  const shadowTex = useMemo(() => makeShadowTexture(), []);

  // lightweight icy placeholder shown only while the real bottle is still being built
  const ghost = useRef<THREE.Mesh>(null);
  const ghostFade = useRef(1);
  const ghostGeo = useMemo(() => {
    const pts = BOTTLE_PROFILE.map(([r, y]) => new THREE.Vector2(r * (MAX_DIAMETER / 2 / 0.66), y * (HEIGHT / 2.68)));
    return new THREE.LatheGeometry(pts, 28);
  }, []);
  const ghostMat = useMemo(
    () =>
    new THREE.MeshBasicMaterial({
      color: FLAVORS[0].accent,
      wireframe: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    }),
    []
  );
  useEffect(() => () => {
    ghostGeo.dispose();
    ghostMat.dispose();
  }, [ghostGeo, ghostMat]);

  const bodyMat = useMemo(() => {
    const m = new THREE.MeshPhysicalMaterial({
      color: '#FFFFFF',
      roughness: 1,
      metalness: 0,
      clearcoat: 0.7,
      clearcoatRoughness: 0.12,
      emissive: new THREE.Color('#FFFFFF'),
      emissiveIntensity: 0,
      alphaTest: 0.5,
      envMapIntensity: 1.05
    });
    addRim(m, rimU);
    return m;
  }, [rimU]);

  const dropMat = useMemo(
    () =>
    new THREE.MeshStandardMaterial({
      color: '#DDE6F0',
      roughness: 0.04,
      metalness: 0,
      transparent: true,
      opacity: 0.3,
      envMapIntensity: 3,
      depthWrite: false
    }),
    []
  );

  // Photos are already downloading from app boot (preloadBottle); build the current flavor as soon as
  // the scene exists, then the other flavor when the browser is idle.
  useEffect(() => {
    let alive = true;
    const aniso = gl.capabilities.getMaxAnisotropy();
    const load = (i: number) =>
    getModel(i, aniso).then((m) => {
      if (alive && m) setModels((prev) => prev[i] === m ? prev : Object.assign([...prev], { [i]: m }));
    });
    type IdleWin = Window & {requestIdleCallback?: (cb: () => void, o?: {timeout: number;}) => number;};
    const idle = (cb: () => void, timeout: number) => {
      const w = window as IdleWin;
      if (w.requestIdleCallback) w.requestIdleCallback(cb, { timeout });else
      setTimeout(cb, Math.min(timeout, 1200));
    };
    const first = useKlyrStore.getState().flavor;
    load(first).then(() => idle(() => alive && load(first === 0 ? 1 : 0), 4000));
    return () => {
      alive = false;
    };
  }, [gl]);

  // pulling the bulb or switching flavor builds what's needed right away
  const litOn = useRef(false);
  useEffect(() => {
    if (models[flavor]) return;
    if (!litOn.current && !S.litOn) return;
    getModel(flavor, gl.capabilities.getMaxAnisotropy()).then((m) => {
      if (m) setModels((prev) => Object.assign([...prev], { [flavor]: m }));
    });
  }, [flavor, models, gl]);

  const model = models[flavor] || models[0] || models[1];

  useEffect(() => {
    if (!model) return;
    bodyMat.map = model.tex;
    bodyMat.emissiveMap = model.tex;
    bodyMat.roughnessMap = model.wet;
    bodyMat.needsUpdate = true;
  }, [model, bodyMat]);

  const drops = useMemo(() => model ? buildDrops(model, dropMat) : null, [model, dropMat]);
  useEffect(() => () => {
    drops?.dispose();
  }, [drops]);
  useEffect(() => () => {
    shadowTex.dispose();
    bodyMat.dispose();
    dropMat.dispose();
  }, [shadowTex, bodyMat, dropMat]);

  useFrame(({ camera }, dtRaw) => {
    const g = group.current;
    const f = floater.current;
    if (!g || !f) return;
    const dt = Math.min(dtRaw, 0.05);
    g.visible = S.lit > 0.04;

    // placeholder fades out the moment the real bottle is ready
    ghostFade.current = THREE.MathUtils.damp(ghostFade.current, model ? 0 : 1, model ? 5 : 2, dt);
    if (ghost.current) {
      ghost.current.visible = ghostFade.current > 0.01;
      ghostMat.color.copy(S.accent);
      ghostMat.opacity = ghostFade.current * S.lit * (0.12 + 0.08 * Math.sin(S.time * 2.4));
    }

    // bulb pulled before the idle preload started: kick the build immediately
    if (S.litOn && !litOn.current) {
      litOn.current = true;
      if (!model) {
        const i = useKlyrStore.getState().flavor;
        getModel(i, gl.capabilities.getMaxAnisotropy()).then((m) => {
          if (m) setModels((prev) => prev[i] === m ? prev : Object.assign([...prev], { [i]: m }));
        });
      }
    }

    if (lastFlavor.current !== flavor) {
      lastFlavor.current = flavor;
      pop.current = 0.9;
    }
    pop.current = THREE.MathUtils.damp(pop.current, S.lit > 0.5 ? 1 : 0.92, 3, dt);
    f.scale.setScalar(pop.current);

    // slow, continuous 360° turntable that starts with the label facing the viewer
    const face = Math.atan2(camera.position.x - g.position.x, camera.position.z - g.position.z);
    if (yaw.current === null) yaw.current = face;
    if (S.reduced) yaw.current = THREE.MathUtils.damp(yaw.current, face, 2, dt);else
    yaw.current += dt * 0.24 * (0.35 + 0.65 * S.lit);
    f.rotation.y = yaw.current;

    // gentle float + breathing tilt
    const t = S.time;
    const lift = S.reduced ? 0.04 : 0.06 + Math.sin(t * 0.62) * 0.035;
    f.position.y = lift;
    f.rotation.z = S.reduced ? 0 : Math.sin(t * 0.41) * 0.018;
    f.rotation.x = S.reduced ? 0 : Math.sin(t * 0.33 + 1.2) * 0.012;

    // contact shadow tightens as the bottle dips
    if (shadow.current) {
      const k = 1 - (lift - 0.025) * 3;
      shadow.current.scale.setScalar(1.15 + (1 - k) * 0.35);
      (shadow.current.material as THREE.MeshBasicMaterial).opacity = 0.75 * k * Math.min(1, S.lit * 1.4);
    }

    rimU.uRim.value = S.lit;
    rimU.uRimB.value.copy(S.accent);
    bodyMat.emissiveIntensity = 0.2 * S.lit;
  });

  return (
    <group data-ev-id="ev_4afbd3b3aa" ref={group} position={[0, 0.02, 0]}>
      <mesh data-ev-id="ev_3b5b281c28" ref={shadow} rotation-x={-Math.PI / 2} position={[0, 0.004, 0]} renderOrder={-1}>
        <planeGeometry data-ev-id="ev_b0f3a5d2c1" args={[2, 2]} />
        <meshBasicMaterial data-ev-id="ev_a2334b531d" map={shadowTex} transparent depthWrite={false} opacity={0} />
      </mesh>
      <group data-ev-id="ev_c7740d8a58" ref={floater}>
        <mesh data-ev-id="ev_bt_ghost" ref={ghost} geometry={ghostGeo} material={ghostMat} />
        {model &&
        <>
            <mesh data-ev-id="ev_3b986469c4" geometry={model.front} material={bodyMat} />
            <mesh data-ev-id="ev_d6e1a2f4b7" geometry={model.back} material={bodyMat} />
            {drops && <primitive data-ev-id="ev_f1b9c3e7a5" object={drops} />}
          </>
        }
      </group>
    </group>);

}
