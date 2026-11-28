import * as THREE from 'three';

// Turns a studio product photo into a 3D bottle (lathe) and caches the processed cut-out in the browser,
// so repeat visits load a small cropped image instead of the full-size photo.

const HEIGHT = 2.9;
const MAX_DIAMETER = 1.6;
const SAMPLES = 140;
const CACHE = 'klyr-bottle-v2';

export type BottleModel = {
  geo: THREE.BufferGeometry;
  tex: THREE.Texture;
  profile: {y: number;r: number;}[];
  height: number;
};

type Meta = {
  pts: [number, number][];
  cen: number[]; // label centre per profile point, in crop pixels
  cw: number;
  ch: number;
  unit: number;
  totalH: number;
  rows: number;
  y1: number; // bottom row, in crop pixels
};

async function decode(blob: Blob, maxSide?: number): Promise<ImageBitmap | HTMLImageElement> {
  if ('createImageBitmap' in window) {
    try {
      if (!maxSide) return await createImageBitmap(blob);
      const probe = await createImageBitmap(blob);
      const s = Math.min(1, maxSide / Math.max(probe.width, probe.height));
      if (s >= 1) return probe;
      const w = Math.round(probe.width * s);
      const h = Math.round(probe.height * s);
      probe.close();
      return await createImageBitmap(blob, { resizeWidth: w, resizeHeight: h, resizeQuality: 'high' });
    } catch {
      /* fall through */
    }
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = URL.createObjectURL(blob);
  });
}

/** cut the bottle out of the photo and measure its silhouette */
function analyse(src: ImageBitmap | HTMLImageElement): {crop: HTMLCanvasElement;meta: Meta;} | null {
  const scale = Math.min(1, 1800 / Math.max(src.width, src.height));
  const w = Math.max(1, Math.round(src.width * scale));
  const h = Math.max(1, Math.round(src.height * scale));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(src, 0, 0, w, h);
  const px = ctx.getImageData(0, 0, w, h).data;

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
  const bgMask = new Uint8Array(w * h);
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

  // longest solid run per row (ignores specks / floor shadow); inset 1px to drop the halo
  const left = new Float32Array(h).fill(-1);
  const right = new Float32Array(h).fill(-1);
  for (let y = 0; y < h; y++) {
    let bestL = -1,bestR = -1,runL = -1;
    for (let x = 0; x <= w; x++) {
      const on = x < w && !bgMask[y * w + x];
      if (on && runL < 0) runL = x;
      if (!on && runL >= 0) {
        if (x - 1 - runL > bestR - bestL) {bestL = runL;bestR = x - 1;}
        runL = -1;
      }
    }
    if (bestL >= 0 && bestR - bestL > 4) {
      left[y] = bestL + 1;
      right[y] = bestR - 1;
    }
  }
  let peak = 0;
  for (let y = 0; y < h; y++) if (left[y] >= 0) peak = Math.max(peak, right[y] - left[y]);
  let y0 = -1,y1 = -1;
  for (let y = 0; y < h; y++) if (left[y] >= 0 && right[y] - left[y] > peak * 0.12) {if (y0 < 0) y0 = y;y1 = y;}
  if (y0 < 0 || y1 - y0 < 40) return null;
  const rows = y1 - y0 + 1;
  if (peak / rows > 0.9) return null;

  // crop to the bottle only, transparent outside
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
  // bleed edge colours outward so no studio tint shows at the silhouette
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

  // smooth, symmetric turned profile
  let unit = HEIGHT / rows;
  if (peak * unit > MAX_DIAMETER) unit = MAX_DIAMETER / peak;
  const totalH = rows * unit;
  const half: number[] = [];
  const ctr: number[] = [];
  let lastL = left[y0],lastR = right[y0];
  for (let s = 0; s < SAMPLES; s++) {
    const t = s / (SAMPLES - 1);
    const row = Math.round(y1 - t * (rows - 1));
    if (left[row] >= 0) {lastL = left[row];lastR = right[row];}
    half.push((lastR - lastL) / 2);
    ctr.push((lastR + lastL) / 2);
  }
  const smooth = (arr: number[], rad: number) => arr.map((_, i) => {
    let a = 0,m = 0;
    for (let d = -rad; d <= rad; d++) {
      const j = i + d;
      if (j >= 0 && j < arr.length) {a += arr[j];m++;}
    }
    return a / m;
  });
  const sm = smooth(smooth(half, 2), 1);
  const centers = smooth(ctr, 4);

  const pts: [number, number][] = [[0.001, 0]];
  const cen: number[] = [centers[0] - ox];
  for (let s = 0; s < SAMPLES; s++) {
    const heel = s < 3 ? 0.9 + s * 0.035 : 1; // softly rounded base
    pts.push([Math.max(0.004, sm[s] * unit * heel), s / (SAMPLES - 1) * totalH]);
    cen.push(centers[s] - ox);
  }
  pts.push([0.001, totalH]);
  cen.push(centers[SAMPLES - 1] - ox);

  return { crop, meta: { pts, cen, cw, ch, unit, totalH, rows, y1: y1 - oy } };
}

function toModel(meta: Meta, img: TexImageSource, maxAniso: number): BottleModel {
  const pts = meta.pts.map(([x, y]) => new THREE.Vector2(x, y));
  const geo = new THREE.LatheGeometry(pts, 160);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const P = pts.length;
  for (let i = 0; i < pos.count; i++) {
    const j = i % P;
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.max(1e-5, pts[j].x);
    // front half: the photo as-is; back half: the label's edge colours (never mirrored text)
    let xs = x;
    if (z < 0) xs = Math.sign(x || 1) * r * (0.9 + 0.06 * (-z / r));
    const u = (meta.cen[j] + xs / meta.unit * 0.96) / meta.cw;
    const rowPx = meta.y1 - y / meta.totalH * (meta.rows - 1);
    uv.setXY(i, THREE.MathUtils.clamp(u, 0, 1), 1 - THREE.MathUtils.clamp(rowPx / (meta.ch - 1), 0, 1));
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();

  const tex = new THREE.Texture(img);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.needsUpdate = true;
  return { geo, tex, profile: meta.pts.map(([r, y]) => ({ y, r })), height: meta.totalH };
}

const canCache = () => typeof caches !== 'undefined';

async function fromCache(key: string, maxAniso: number): Promise<BottleModel | null> {
  if (!canCache()) return null;
  try {
    const cache = await caches.open(CACHE);
    const [metaRes, imgRes] = await Promise.all([cache.match(`/__klyr/${key}.json`), cache.match(`/__klyr/${key}.img`)]);
    if (!metaRes || !imgRes) return null;
    const meta = (await metaRes.json()) as Meta;
    const img = await decode(await imgRes.blob());
    return toModel(meta, img as TexImageSource, maxAniso);
  } catch {
    return null;
  }
}

async function toCache(key: string, crop: HTMLCanvasElement, meta: Meta) {
  if (!canCache()) return;
  try {
    const blob = await new Promise<Blob | null>((r) => crop.toBlob(r, 'image/webp', 0.92));
    if (!blob) return;
    const cache = await caches.open(CACHE);
    await Promise.all([
    cache.put(`/__klyr/${key}.json`, new Response(JSON.stringify(meta), { headers: { 'content-type': 'application/json' } })),
    cache.put(`/__klyr/${key}.img`, new Response(blob, { headers: { 'content-type': blob.type } }))]
    );
  } catch {
    /* caching is a bonus */
  }
}

const inflight = new Map<string, Promise<BottleModel | null>>();

/** Loads (and caches) the 3D bottle for a product photo URL. */
export function loadBottleModel(url: string, maxAniso: number): Promise<BottleModel | null> {
  const hit = inflight.get(url);
  if (hit) return hit;
  const key = url.split('/').pop()!.replace(/[^a-zA-Z0-9._-]/g, '_');
  const p = (async () => {
    const cached = await fromCache(key, maxAniso);
    if (cached) return cached;
    const res = await fetch(url, { cache: 'force-cache' });
    if (!res.ok) return null;
    const src = await decode(await res.blob(), 2400); // decoded + downscaled off the main thread
    const result = analyse(src);
    if ('close' in src) src.close();
    if (!result) return null;
    void toCache(key, result.crop, result.meta);
    return toModel(result.meta, result.crop, maxAniso);
  })().catch(() => null);
  inflight.set(url, p);
  return p;
}
