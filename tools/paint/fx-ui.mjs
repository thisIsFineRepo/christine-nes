// Effects (sparks, smoke, chrome glints, rain; fire lives in fire.mjs/burning.mjs) and UI (font, dialogue frame, radio dash).
import { Pix, bayer, hash2 } from '../lib/pix.mjs';
import { P } from '../lib/palette.mjs';
import { GLYPHS, FONT_ORDER } from './font.mjs';

export function paintFont() {
  const cols = 16, n = FONT_ORDER.length, rows = Math.ceil(n / cols);
  const img = new Pix(cols * 8, rows * 8);
  [...FONT_ORDER].forEach((ch, i) => {
    const g = GLYPHS[ch], ox = (i % cols) * 8, oy = Math.floor(i / cols) * 8;
    for (let y = 0; y < 7; y++) for (let x = 0; x < 5; x++) if (g[y][x] === '1') img.set(ox + x + 1, oy + y, P.white);
  });
  return img;
}

export function paintSparks() { // 4 frames 8x8
  const img = new Pix(32, 8);
  const f = [
    [[3, 3, P.white], [4, 3, P.lamp], [3, 4, P.lamp], [2, 2, P.amberL], [5, 5, P.amberL]],
    [[1, 1, P.amberL], [6, 1, P.lamp], [3, 3, P.white], [6, 6, P.amberL], [1, 5, P.amber], [4, 4, P.lamp]],
    [[0, 0, P.amber], [7, 0, P.amberL], [7, 7, P.amber], [0, 6, P.amberD], [3, 3, P.amberL]],
    [[0, 0, P.amberD], [7, 1, P.amberD], [6, 7, P.amberD]],
  ];
  f.forEach((pts, i) => pts.forEach(([x, y, c]) => img.set(i * 8 + x, y, c)));
  return img;
}

export function paintSmoke() { // 4 frames 16x16
  const img = new Pix(64, 16);
  for (let i = 0; i < 4; i++) {
    const r = 3 + i * 1.6;
    img.ellipse(i * 16 + 8, 8, r, r, (x, y, dx, dy) => {
      const keep = bayer(x, y) < 0.9 - i * 0.2 - Math.hypot(dx, dy) * 0.3;
      return keep ? (dx + dy < -0.3 ? P.steelL : i > 1 ? P.slate : P.steel) : undefined;
    }, (x, y) => bayer(x, y) < 0.9 - i * 0.2);
  }
  return img;
}

export function paintGlints() { // chrome/strain glint as metal resets, 4 frames 8x8
  const img = new Pix(32, 8);
  const shapes = [
    [[3, 3]],
    [[3, 2], [2, 3], [3, 3], [4, 3], [3, 4]],
    [[3, 0], [3, 1], [3, 2], [0, 3], [1, 3], [2, 3], [3, 3], [4, 3], [5, 3], [6, 3], [3, 4], [3, 5], [3, 6], [1, 1], [5, 5], [5, 1], [1, 5]],
    [[3, 1], [1, 3], [5, 3], [3, 5]],
  ];
  shapes.forEach((pts, i) => pts.forEach(([x, y]) => img.set(i * 8 + x, y, (x === 3 && y === 3) ? P.white : i === 2 && (x + y) % 2 ? P.strain : P.strainH)));
  return img;
}

export function paintRain() { // 2 rain streaks 4x4 + skid 4x4
  const img = new Pix(12, 4);
  img.set(1, 3, P.steelL); img.set(2, 2, P.steelL); img.set(2, 1, P.steel);
  img.set(5, 3, P.steel); img.set(6, 2, P.slate);
  img.rect(8, 0, 4, 4, '#0b0b10a0');
  return img;
}

// Dialogue 9-slice frame (24x24): chrome bezel with dark glass.
export function paintFrame() {
  const img = new Pix(24, 24);
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    const e = Math.min(x, y, 23 - x, 23 - y);
    img.set(x, y, e === 0 ? P.ink : e === 1 ? (x < 12 && y < 12 ? P.chromeL : P.chrome) : e === 2 ? P.chromeD : e === 3 ? P.ink : bayer(x, y) < 0.15 ? P.indigo : P.night);
  }
  for (const [x, y] of [[1, 1], [22, 1], [1, 22], [22, 22]]) img.set(x, y, P.furyL);
  return img;
}

// Dash strip 256x24: the car's own AM radio is the charge gauge. Needle/lamps drawn at runtime.
export function paintDash() {
  const img = new Pix(256, 24);
  for (let y = 0; y < 24; y++) for (let x = 0; x < 256; x++) {
    let c = y === 0 ? P.ink : y === 1 ? P.furyH : y < 4 ? P.furyL : y < 20 ? (bayer(x, y) < 0.2 ? P.fury : P.furyD) : P.furyK;
    img.set(x, y, c);
  }
  // radio bezel (x 92..164)
  for (let y = 3; y < 22; y++) for (let x = 90; x < 166; x++) {
    const e = Math.min(x - 90, y - 3, 165 - x, 21 - y);
    img.set(x, y, e === 0 ? P.ink : e === 1 ? P.chromeL : e === 2 ? P.chrome : e === 3 ? P.chromeD : P.amberD);
  }
  // dial face with frequency ticks
  for (let x = 98; x < 158; x++) for (let y = 7; y < 18; y++) img.set(x, y, bayer(x, y) < 0.35 ? '#8a5e22' : P.amberD);
  for (let x = 100; x < 157; x += 4) { img.set(x, 8, P.lampM); if ((x - 100) % 12 === 0) img.set(x, 9, P.lampM); }
  const nums = ['55', '70', '90', '12', '16'];
  nums.forEach((n, i) => { const x = 100 + i * 13; [...n].forEach((ch, k) => { const g = GLYPHS[ch]; for (let gy = 0; gy < 7; gy += 2) for (let gx = 0; gx < 5; gx += 2) if (g[gy][gx] === '1') img.set(x + k * 4 + gx / 2, 12 + gy / 2, P.lamp); }); });
  // knobs
  for (const kx of [94, 161]) { img.ellipse(kx, 12.5, 2.5, 3.5, P.chrome); img.set(kx - 1, 11, P.chromeL); }
  // speedo (left) and condition lamps (right) housings
  for (let y = 4; y < 21; y++) for (let x = 8; x < 82; x++) { const e = Math.min(x - 8, y - 4, 81 - x, 20 - y); img.set(x, y, e === 0 ? P.ink : e === 1 ? P.chrome : P.ink); }
  for (let y = 4; y < 21; y++) for (let x = 174; x < 248; x++) { const e = Math.min(x - 174, y - 4, 247 - x, 20 - y); img.set(x, y, e === 0 ? P.ink : e === 1 ? P.chrome : P.ink); }
  return img;
}
