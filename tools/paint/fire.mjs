// The burning Fury. A deterministic, seamlessly looping pixel-fire renderer, plus a fire-lit "scorch" pass for
// the body underneath. Used for three views of the same flames: garage-scale side, head-on cinematic, and the
// 16 overhead headings. Nothing here is a tint: fire is built from heat that rises off real panels.
//
// How it works (per frame f of N, t = f / N):
//  1. sources: the caller paints heat (0..1) where the car is burning: engine bay, cabin through the glass,
//     wheel wells, rear deck.
//  2. heat rises row by row (bottom-up), leaning with the car's motion and swaying on a sine that is periodic
//     in t, widening a little as it climbs and cooling by `decay` per row.
//  3. two octaves of value noise, periodic vertically and scrolled exactly one period per loop, are subtracted
//     to tear the heat into tongues and detached licks. Frame N wraps back to frame 0 with no seam.
//  4. the value is banded into 5 fire colours (white-hot core to deep red) with ordered dither only at band
//     edges, so it reads as drawn pixels, not a gradient.
//  5. smoke is a second, slower-cooling heat field with heavier noise; embers are looping particles.
import { Pix, bayer, hash2 } from '../lib/pix.mjs';
import { P } from '../lib/palette.mjs';

export const FIRE = { core: '#fff7d6', hot: '#ffd24a', orange: '#f6952b', red: '#dc4b22', deep: '#8e1d18' };
export const SMOKE = { lit: '#5a3a2e', mid: '#33262a', dark: '#1c161c' };
const TAU = Math.PI * 2;

// value noise, periodic in y with `py` lattice cells (x is effectively unbounded)
function vnoise(x, y, py, seed) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const w = v => ((v % py) + py) % py;
  const a = hash2(ix, w(iy), seed), b = hash2(ix + 1, w(iy), seed), c = hash2(ix, w(iy + 1), seed), d = hash2(ix + 1, w(iy + 1), seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
// turbulence that scrolls upward exactly one period per loop
function turb(x, y, t, seed, scale = 1) {
  const c1 = 7 * scale, c2 = 3.5 * scale, per = 6;
  const n1 = vnoise(x / c1, (y + t * c1 * per) / c1, per, seed);
  const n2 = vnoise(x / c2 + 9.3, (y + t * c2 * per) / c2, per, seed + 17);
  return n1 * 0.62 + n2 * 0.38;
}

// Rise a source field into a heat field. src: Float32Array(w*h). Returns Float32Array(w*h).
export function riseHeat(src, w, h, t, { reach = 34, lean = 0, sway = 0.7, spread = 0.86, seed = 1 } = {}) {
  const H = new Float32Array(w * h);
  // each column gets its own reach (tall tongues between shorter ones), drifting sideways once per loop
  const decays = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const k = 0.72 + 0.5 * (0.5 + 0.5 * Math.sin(x * 0.29 + seed * 1.7 + t * TAU)) * (0.6 + 0.4 * Math.sin(x * 0.071 - t * TAU + seed));
    decays[x] = Math.exp(Math.log(0.12) / (reach * k));
  }
  for (let y = h - 1; y >= 0; y--) for (let x = 0; x < w; x++) {
    let v = src[y * w + x];
    if (y < h - 1) {
      const wob = Math.sin(y * 0.23 + x * 0.045 + t * TAU + seed) * sway + Math.sin(y * 0.11 - t * TAU * 2 + seed * 3) * sway * 0.5;
      const sxp = Math.round(x + lean + wob), r = (y + 1) * w;
      const up = sxp >= 0 && sxp < w ? H[r + sxp] : 0;
      const side = Math.max(x > 0 ? H[r + x - 1] : 0, x < w - 1 ? H[r + x + 1] : 0);
      v = Math.max(v, up * decays[x], side * decays[x] * spread);
    }
    H[y * w + x] = v;
  }
  return H;
}

// Paint a fire layer (and optionally smoke + embers) for heat field H into img at (ox, oy).
// mask(x, y) -> true where the fire may draw only its hotter bands (used over the body so it stays readable).
export function paintFire(img, H, w, h, t, { ox = 0, oy = 0, seed = 1, rough = 0.3, scale = 1, minBand = 0, mask = null } = {}) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const heat = H[y * w + x]; if (heat < 0.08) continue;
    const n = turb(x, y, t, seed, scale);
    let v = heat * 1.06 - (1 - n) * rough * (1.2 - heat * 0.5);
    v += (bayer(x + ox, y + oy) - 0.5) * 0.07; // ordered dither only matters near band edges
    let band = v > 0.76 ? 5 : v > 0.59 ? 4 : v > 0.43 ? 3 : v > 0.3 ? 2 : v > 0.19 ? 1 : 0;
    if (!band) continue;
    if (mask && band < (typeof mask(x, y) === 'number' ? mask(x, y) : mask(x, y) ? 3 : 0)) continue;
    if (band < minBand) continue;
    img.set(ox + x, oy + y, [null, FIRE.deep, FIRE.red, FIRE.orange, FIRE.hot, FIRE.core][band]);
  }
}
export function paintSmoke(img, H, w, h, t, { ox = 0, oy = 0, seed = 5, scale = 1.4, skip = null } = {}) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const heat = H[y * w + x]; if (heat < 0.05 || (skip && skip(x, y))) continue;
    const n = turb(x * 0.8, y, t, seed, scale);
    const v = heat - (1 - n) * 0.55 + (bayer(x + ox, y + oy) - 0.5) * 0.08;
    if (v < 0.1) continue;
    img.set(ox + x, oy + y, v > 0.5 ? SMOKE.lit : v > 0.24 ? SMOKE.mid : SMOKE.dark);
  }
}
// Looping embers: each rises along its own lane, so frame N == frame 0.
export function paintEmbers(img, t, { x0, y0, w, rise = 40, n = 14, seed = 3, drift = -0.3 }) {
  for (let i = 0; i < n; i++) {
    const ph = (t + hash2(i, 0, seed)) % 1, lx = x0 + hash2(i, 1, seed) * w;
    const x = Math.round(lx + Math.sin(ph * TAU + i) * 2 + drift * ph * rise), y = Math.round(y0 - ph * rise - hash2(i, 2, seed) * 6);
    if (!img.in(x, y)) continue;
    img.set(x, y, ph < 0.3 ? FIRE.core : ph < 0.65 ? FIRE.hot : FIRE.orange);
    if (ph < 0.2) img.set(x, y + 1, FIRE.orange); // a short streak while it is still fast
  }
}

// Fire-lit, soot-scarred body: palette remap (no generic tint), soot blooms, glass glowing from the cabin fire.
const SCORCH = {
  // the red stays red: deeper, with fire-lit highlights where flames lick the top edges
  [P.furyK]: '#240808', [P.furyD]: '#5e1414', [P.fury]: '#a82222', [P.furyL]: '#d8402a', [P.furyH]: '#ff8a4a',
  // white roof and insert go sooty, lit warm only at their brightest
  [P.ivory]: '#b08a72', [P.ivoryS]: '#6a4a3e', [P.ivoryD]: '#3a2622',
  [P.insertD]: '#4a3430', [P.insert]: '#8a6a5a', [P.insertL]: '#d89a6a',
  [P.chromeD]: '#3a2418', [P.chrome]: '#a86a3a', [P.chromeL]: '#ffd890',
  [P.glassK]: '#5a1a10', [P.glass]: '#c8501e', [P.glassL]: '#f6952b', [P.glassH]: '#ffd24a',
  [P.wall]: '#9a7a6a', [P.tireL]: '#2a1a18', [P.steelL]: '#8a6a5a', [P.steel]: '#4a3430', [P.pale]: '#c89a78', [P.white]: '#fff0c8',
  [P.strainH]: '#fff0c8', [P.strain]: '#ff8a4a', [P.slate]: '#2a1a18',
};
const SCORCH_HEX = Object.fromEntries(Object.entries(SCORCH).map(([k, v]) => [parseInt(k.slice(1) + 'ff', 16) >>> 0, v]));
const SOOT = ['#1a1214', '#2a1a18'];
export function scorch(img, { seed = 9, soot = 0.5, keep = null } = {}) {
  img.map((x, y, c) => {
    if (!(c & 0xff)) return undefined;
    if (keep && keep(x, y)) return undefined;
    const sootV = hash2(x >> 2, y >> 1, seed) * 0.7 + hash2(x >> 1, y, seed + 1) * 0.3;
    const m = SCORCH_HEX[c];
    if (m && m !== '#fff0c8' && sootV < soot * 0.32) return SOOT[(x + y) & 1];
    if (m && sootV < soot * 0.42 && bayer(x, y) < 0.5) return SOOT[1];
    return m;
  });
  return img;
}

// Build a source field helper: stamp an ellipse of heat.
export function stamp(src, w, h, cx, cy, rx, ry, v) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    if (x < 0 || y < 0 || x >= w || y >= h) continue;
    const d = Math.hypot((x - cx) / rx, (y - cy) / ry); if (d > 1) continue;
    const i = y * w + x; src[i] = Math.max(src[i], v * (1 - d * d * 0.5));
  }
}
