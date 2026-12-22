import { K } from './input.js';
// Pixel text (font.png from the manifest), tinting, 9-slice frames, ordered dither helpers.
export const W = 256, H = 240;
export const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
export const bayer = (x, y) => BAYER4[(y & 3) * 4 + (x & 3)];

const tintCache = new Map();
function tinted(img, color, version) {
  const key = `${color}|${version}`;
  if (tintCache.has(key)) return tintCache.get(key);
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
  tintCache.set(key, c); return c;
}

export class Gfx {
  constructor(ctx, assets) { this.ctx = ctx; this.assets = assets; }
  text(str, x, y, color = '#fbfcf6', { shadow = '#07080f', align = 'left' } = {}) {
    const a = this.assets.get('font'), img = this.assets.img('font'); if (!img) return;
    str = K(String(str)).toUpperCase();
    if (align === 'center') x -= Math.floor((str.length * 6) / 2);
    if (align === 'right') x -= str.length * 6;
    const draw = (col, ox, oy) => {
      const t = tinted(img, col, this.assets.version);
      for (let i = 0; i < str.length; i++) {
        const idx = a.chars.indexOf(str[i]); if (idx < 0) continue;
        this.ctx.drawImage(t, (idx % 16) * 8, Math.floor(idx / 16) * 8, 8, 8, Math.round(x + i * 6 - 1 + ox), Math.round(y + oy), 8, 8);
      }
    };
    if (shadow) draw(shadow, 1, 1);
    draw(color, 0, 0);
  }
  frame(x, y, w, h) {
    const img = this.assets.img('ui_frame'); if (!img) return;
    const s = 6, c = this.ctx;
    const parts = [[0, 0, s, s, x, y, s, s], [s, 0, 24 - 2 * s, s, x + s, y, w - 2 * s, s], [24 - s, 0, s, s, x + w - s, y, s, s],
      [0, s, s, 24 - 2 * s, x, y + s, s, h - 2 * s], [s, s, 24 - 2 * s, 24 - 2 * s, x + s, y + s, w - 2 * s, h - 2 * s], [24 - s, s, s, 24 - 2 * s, x + w - s, y + s, s, h - 2 * s],
      [0, 24 - s, s, s, x, y + h - s, s, s], [s, 24 - s, 24 - 2 * s, s, x + s, y + h - s, w - 2 * s, s], [24 - s, 24 - s, s, s, x + w - s, y + h - s, s, s]];
    for (const p of parts) c.drawImage(img, ...p);
  }
  // Ordered-dither darkening of a region (for fades / letterbox / vignettes) – stays on the pixel grid.
  ditherFill(x0, y0, w, h, color, amount) {
    if (amount <= 0) return;
    const c = this.ctx; c.fillStyle = color;
    if (amount >= 1) { c.fillRect(x0, y0, w, h); return; }
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (bayer(x, y) < amount) c.fillRect(x, y, 1, 1);
  }
}

// Fast full-screen dither fade using a cached pattern canvas per level (17 levels).
const fadeCache = new Map();
export function fadeLayer(level, color = '#07080f') {
  const k = `${level}|${color}`;
  if (fadeCache.has(k)) return fadeCache.get(k);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); const id = x.createImageData(W, H);
  const r = parseInt(color.slice(1, 3), 16), g = parseInt(color.slice(3, 5), 16), b = parseInt(color.slice(5, 7), 16);
  for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) if (bayer(xx, yy) < level / 16) { const o = (yy * W + xx) * 4; id.data[o] = r; id.data[o + 1] = g; id.data[o + 2] = b; id.data[o + 3] = 255; }
  x.putImageData(id, 0, 0); fadeCache.set(k, c); return c;
}
