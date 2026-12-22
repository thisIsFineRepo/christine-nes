// Native-pixel painting surface used by every asset painter. No smoothing, no anti-aliasing.
import fs from 'node:fs';
import path from 'node:path';
import { encodePNG, decodePNG } from './png.mjs';

export function hex(c) {
  if (c == null) return 0;
  if (typeof c === 'number') return c >>> 0;
  let s = c.replace('#', '');
  if (s.length === 6) s += 'ff';
  return parseInt(s, 16) >>> 0; // RRGGBBAA
}

export const CLEAR = 0;

// 4x4 Bayer matrix, values 0..15
export const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];
export const bayer = (x, y) => (BAYER4[y & 3][x & 3] + 0.5) / 16;

// Deterministic PRNG so every damage dent / snow flake is reproducible build to build.
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
export function hash2(x, y, seed = 0) {
  let h = (x * 374761393 + y * 668265263 + seed * 2246822519) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export class Pix {
  constructor(w, h, fill = CLEAR) {
    this.w = w; this.h = h;
    this.px = new Uint32Array(w * h).fill(hex(fill));
  }
  static fromPNG(file) {
    const img = decodePNG(fs.readFileSync(file));
    const p = new Pix(img.width, img.height);
    for (let i = 0; i < p.px.length; i++) {
      const o = i * 4;
      p.px[i] = ((img.data[o] << 24) | (img.data[o + 1] << 16) | (img.data[o + 2] << 8) | img.data[o + 3]) >>> 0;
    }
    return p;
  }
  in(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  get(x, y) { x |= 0; y |= 0; return this.in(x, y) ? this.px[y * this.w + x] : 0; }
  alpha(x, y) { return this.get(x, y) & 0xff; }
  set(x, y, c) { x = Math.floor(x); y = Math.floor(y); if (this.in(x, y)) this.px[y * this.w + x] = hex(c); }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); }
  hline(x0, x1, y, c) { if (x1 < x0) [x0, x1] = [x1, x0]; for (let x = x0; x <= x1; x++) this.set(x, y, c); }
  vline(x, y0, y1, c) { if (y1 < y0) [y0, y1] = [y1, y0]; for (let y = y0; y <= y1; y++) this.set(x, y, c); }
  line(x0, y0, x1, y1, c) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.set(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  ellipse(cx, cy, rx, ry, c, test) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1 && (!test || test(x, y))) this.set(x, y, typeof c === 'function' ? c(x, y, dx, dy) : c);
      }
  }
  ring(cx, cy, r0, r1, c, ry = 1) {
    for (let y = Math.floor(cy - r1 * ry); y <= Math.ceil(cy + r1 * ry); y++)
      for (let x = Math.floor(cx - r1); x <= Math.ceil(cx + r1); x++) {
        const dx = x + 0.5 - cx, dy = (y + 0.5 - cy) / ry, d = Math.hypot(dx, dy);
        if (d <= r1 && d > r0) this.set(x, y, typeof c === 'function' ? c(x, y, dx, dy, d) : c);
      }
  }
  poly(pts, c) {
    let minY = Infinity, maxY = -Infinity;
    for (const [, y] of pts) { minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
    for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
      const yc = y + 0.5, xs = [];
      for (let i = 0; i < pts.length; i++) {
        const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
        if ((y0 <= yc && y1 > yc) || (y1 <= yc && y0 > yc)) xs.push(x0 + ((yc - y0) / (y1 - y0)) * (x1 - x0));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2)
        for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) this.set(x, y, typeof c === 'function' ? c(x, y) : c);
    }
  }
  // Ordered-dither blend between two colors over a region test.
  dither(x, y, w, h, c1, c2, t) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const tt = typeof t === 'function' ? t(x + i, y + j) : t;
      this.set(x + i, y + j, bayer(x + i, y + j) < tt ? c2 : c1);
    }
  }
  map(fn) { // fn(x,y,c) -> new color or undefined
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const r = fn(x, y, this.px[y * this.w + x]);
      if (r !== undefined) this.px[y * this.w + x] = hex(r);
    }
  }
  blit(src, dx, dy, opts = {}) {
    const { flip = false, sx = 0, sy = 0, sw = src.w, sh = src.h } = opts;
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
      const c = src.get(sx + (flip ? sw - 1 - x : x), sy + y);
      if ((c & 0xff) > 0) this.set(dx + x, dy + y, c);
    }
  }
  // 1px outline around opaque pixels, written only into transparent pixels.
  outline(c, diag = false) {
    const out = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (this.alpha(x, y)) continue;
      const n = this.alpha(x - 1, y) || this.alpha(x + 1, y) || this.alpha(x, y - 1) || this.alpha(x, y + 1) ||
        (diag && (this.alpha(x - 1, y - 1) || this.alpha(x + 1, y - 1) || this.alpha(x - 1, y + 1) || this.alpha(x + 1, y + 1)));
      if (n) out.push([x, y]);
    }
    for (const [x, y] of out) this.set(x, y, typeof c === 'function' ? c(x, y) : c);
  }
  clone() { const p = new Pix(this.w, this.h); p.px.set(this.px); return p; }
  sub(x, y, w, h) { const p = new Pix(w, h); p.blit(this, 0, 0, { sx: x, sy: y, sw: w, sh: h }); return p; }
  colors() { const s = new Set(); for (const c of this.px) if (c & 0xff) s.add(c); return s; }
  save(file) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const rgba = new Uint8Array(this.w * this.h * 4);
    for (let i = 0; i < this.px.length; i++) {
      const c = this.px[i];
      rgba[i * 4] = c >>> 24; rgba[i * 4 + 1] = (c >>> 16) & 0xff; rgba[i * 4 + 2] = (c >>> 8) & 0xff; rgba[i * 4 + 3] = c & 0xff;
    }
    fs.writeFileSync(file, encodePNG(this.w, this.h, rgba));
  }
  // Nearest-neighbour integer upscale (for review captures only).
  scaled(k) {
    const p = new Pix(this.w * k, this.h * k);
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) p.px[y * p.w + x] = this.px[((y / k) | 0) * this.w + ((x / k) | 0)];
    return p;
  }
}

export function sheet(frames, cols) {
  const fw = frames[0].w, fh = frames[0].h, rows = Math.ceil(frames.length / cols);
  const s = new Pix(fw * cols, fh * rows);
  frames.forEach((f, i) => s.blit(f, (i % cols) * fw, Math.floor(i / cols) * fh));
  return s;
}
