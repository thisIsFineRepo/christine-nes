// Chapter 3, "A New Arnie": Rockbridge High's field on a Friday night (a 768-wide scrolling side view:
// light towers, packed bleachers, mown stripes and yard lines, the end zone, and past the fence the
// parking lot where a red-and-white Fury sits with her lamps off), plus a half-scale Christine for that lot.
import { Pix, bayer, hash2 } from '../lib/pix.mjs';
import { P } from '../lib/palette.mjs';
import { STATES } from './states.mjs';
import { paintSide } from './car-side.mjs';
import { text } from './garage.mjs';

export const FIELD = { w: 768, walkY: 214, endZone: [576, 656], goalX: 664, fenceX: 676, lotY: 150, carX: 724 };

export function paintField() {
  const W = FIELD.w, img = new Pix(W, 240);
  // night sky, washed paler toward the lights
  for (let y = 0; y < 150; y++) for (let x = 0; x < W; x++) {
    const glow = Math.max(...[72, 360, 620].map(tx => 1 - Math.hypot((x - tx) / 260, (y - 20) / 120)));
    const t = y / 150 + glow * 0.6, b = bayer(x, y);
    img.set(x, y, t > 0.95 ? '#2a3550' : t > 0.7 ? (b < (t - 0.7) * 4 ? '#2a3550' : '#1c2440') : t > 0.4 ? (b < (t - 0.4) * 3.3 ? '#1c2440' : '#121830') : '#0c1024');
  }
  for (let i = 0; i < 40; i++) { const x = Math.floor(hash2(i, 0, 71) * W), y = Math.floor(hash2(i, 1, 71) * 50); if (hash2(x, y, 3) < 0.6) img.set(x, y, '#8592a8'); }
  // distant hills and the lot's horizon on the right
  for (let x = 0; x < W; x++) { const h = 118 + Math.round(Math.sin(x * 0.02) * 4 + Math.sin(x * 0.07) * 2); for (let y = h; y < 150; y++) img.set(x, y, bayer(x, y) < 0.3 ? '#151c22' : '#10161a'); }
  // bleachers: stepped rows of a packed home crowd (x 0..540), red and white pennants
  for (let y = 70; y < 140; y++) for (let x = 0; x < 548; x++) {
    const row = Math.floor((y - 70) / 5), inRow = (y - 70) % 5;
    const left = 12 - row * 2, right = 536 + row * 2;
    if (x < left || x > right) continue;
    let c = inRow === 4 ? '#3a3e48' : inRow === 3 ? '#5a5e68' : null;  // bench plank + riser
    if (!c) {
      const n = hash2(x >> 1, row, 77), lit = hash2(x >> 3, row, 78);
      c = n < 0.22 ? '#0c0e14' : inRow === 0 ? (n < 0.5 ? '#a07a5a' : n < 0.62 ? '#c49a7a' : '#22222c') : n < 0.34 ? '#8a2028' : n < 0.4 ? '#b4b2a8' : n < 0.6 ? '#2a3866' : n < 0.8 ? '#3e342c' : '#22302a';
      if (lit < 0.04 && inRow < 2) c = '#f3c66e';                                                       // a flashbulb, a cigarette
    }
    img.set(x, y, c);
  }
  for (let x = 0; x < 548; x++) img.set(x, 140, '#24282e'); for (let x = 0; x < 548; x++) img.set(x, 141, '#14161a');
  for (let i = 0; i < 9; i++) { const px = 30 + i * 60; img.vline(px, 58, 70, '#8a8d94'); for (let y = 0; y < 6; y++) for (let x = 0; x < 9 - y; x++) img.set(px + 1 + x, 58 + y, i % 2 ? '#efede4' : '#b52832'); }
  // press box over the fifty
  img.rect(250, 40, 76, 24, '#3a3e48'); img.rect(254, 46, 68, 10, '#f3c66e'); for (let x = 256; x < 322; x += 9) img.vline(x, 46, 55, '#3a3e48');
  img.hline(248, 327, 39, '#8a8d94'); text(img, 'ROCKBRIDGE', 259, 58, '#efede4');
  // light towers: steel lattice, banks of lamps blazing, halos dithered into the sky
  for (const tx of [72, 360, 620]) {
    for (let y = 22; y < 140; y++) { img.set(tx - 2, y, '#4a4e58'); img.set(tx + 2, y, '#4a4e58'); if ((y + tx) % 8 === 0) { img.set(tx - 1, y, '#3a3e48'); img.set(tx, y + 1, '#3a3e48'); img.set(tx + 1, y + 2, '#3a3e48'); } }
    for (let y = -14; y <= 14; y++) for (let x = -34; x <= 34; x++) { const e = Math.hypot(x / 34, y / 14); if (e < 1 && bayer(tx + x, 14 + y) < (1 - e) * 0.9) img.set(tx + x, 14 + y, e < 0.45 ? '#fff7d6' : '#d8d0a8'); }
    img.rect(tx - 16, 8, 33, 11, '#2a2e38');
    for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { img.rect(tx - 14 + i * 5, 9 + r * 5, 4, 4, '#fff7d6'); img.set(tx - 14 + i * 5, 12 + r * 5, '#f3c66e'); }
  }
  // past the end zone: chain-link fence, then the dark lot on a rise (where she waits)
  for (let y = 120; y < 156; y++) for (let x = FIELD.fenceX; x < W; x++) if ((x + y) % 5 === 0 || (x - y) % 5 === 0) img.set(x, y, '#5a5e68');
  img.hline(FIELD.fenceX, W - 1, 119, '#8a8d94'); for (let x = FIELD.fenceX; x < W; x += 22) img.vline(x, 119, 156, '#6a6e74');
  for (let y = 142; y < 156; y++) for (let x = FIELD.fenceX + 1; x < W; x++) if (!((x + y) % 5 === 0 || (x - y) % 5 === 0)) img.set(x, y, bayer(x, y) < 0.3 ? '#22262c' : '#1a1d22');
  // the field: sideline, mown stripes, yard lines, numbers; the end zone in red with the school's name
  for (let y = 150; y < 240; y++) for (let x = 0; x < W; x++) {
    let c;
    if (y < 156) c = x < FIELD.fenceX ? (bayer(x, y) < 0.4 ? '#3a5a2e' : '#2e4a26') : null;
    else {
      const stripe = Math.floor(x / 48) % 2, d = y > 180 ? 0 : 1;
      c = stripe ? (bayer(x, y) < 0.3 ? '#4a7a3a' : '#3e6a32') : (bayer(x, y) < 0.3 ? '#3e6a32' : '#365e2c');
      if (d && bayer(x, y) < 0.2) c = '#2e5228';
      if (y === 160 || y === 161) c = '#e6e2d6';                                                       // sideline
      if (x >= FIELD.endZone[0] && x < FIELD.endZone[1] && y > 161) c = bayer(x, y) < 0.35 ? '#8a2028' : '#6d1425';
      if (x % 48 === 0 && x < FIELD.endZone[0] && y > 161) c = '#e6e2d6';                              // yard lines
      if ((x === FIELD.endZone[0] || x === FIELD.endZone[0] + 1) && y > 161) c = '#efede4';             // goal line
      if (x >= FIELD.endZone[1] && hash2(x, y, 9) < 0.5) c = '#2e4a26';
    }
    if (c) img.set(x, y, c);
  }
  const nums = ['G', '10', '20', '30', '40', '50', '40', '30', '20', '10'];
  nums.forEach((n, i) => { if (i > 0 && i * 48 + 48 < FIELD.endZone[0]) text(img, n, i * 48 + 48 - n.length * 3 + 1, 228, '#c8c6bc'); });
  text(img, 'ROCKBRIDGE', FIELD.endZone[0] + 10, 188, '#efede4');
  // goal post: yellow, tall
  const gx = FIELD.goalX; for (let y = 96; y < 214; y++) { img.set(gx, y, y < 160 ? '#f0d070' : '#c8a040'); img.set(gx + 1, y, '#8a6a24'); }
  img.hline(gx - 18, gx + 18, 120, '#f0d070'); img.hline(gx - 18, gx + 18, 121, '#8a6a24');
  for (const ux of [gx - 18, gx + 18]) { img.vline(ux, 70, 120, '#f0d070'); img.vline(ux + 1, 70, 120, '#8a6a24'); }
  // the bench and a water cooler on the near sideline
  img.rect(120, 152, 70, 3, '#6a4a30'); img.rect(122, 155, 2, 4, '#3a2a1e'); img.rect(186, 155, 2, 4, '#3a2a1e');
  img.rect(204, 146, 8, 10, '#e35042'); img.rect(204, 146, 8, 2, '#efede4');
  return img;
}

// Christine across the lot, half scale: each 2x2 block keeps its most common opaque colour, so the
// silhouette, chrome line and four lamps survive. Frame 1: lamps blazing, two heads close in the glass.
export function paintChristineFar() {
  const big = paintSide(STATES.pristine), lit = paintSide(STATES.pristine, { lightsLayer: true });
  const W = 64, H = 32, out = new Pix(W * 2, H);
  for (let f = 0; f < 2; f++) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const counts = new Map();
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const c = big.get(x * 2 + dx, y * 2 + dy); if (!(c & 0xff)) continue;
        counts.set(c, (counts.get(c) || 0) + 1);
      }
      if (counts.size === 0 || [...counts.values()].reduce((a, b) => a + b) < 2) continue;
      const best = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
      out.set(f * W + x, y, best);
      if (f === 1) { const l = lit.get(x * 2, y * 2) || lit.get(x * 2 + 1, y * 2 + 1); if (l & 0xff) out.set(f * W + x, y, '#fff7d6'); }
    }
    // two silhouettes in the cabin, leaning together
    for (const [hx, hy] of [[29, 14], [33, 13]]) for (let dy = 0; dy < 4; dy++) for (let dx = 0; dx < 3; dx++) if (!(dy === 0 && dx !== 1)) out.set(f * W + hx + dx, hy + dy, '#0c0e14');
  }
  return out;
}
