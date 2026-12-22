// Epilogue: the salvage yard at dawn, the baler, and what's left of her.
//   yard        256x240 overcast dawn behind Darnell's. Cube stacks and junk ridges in the haze, a crane boom, chain-link,
//               the baler (an open steel chamber, ram housing at the left), its control box on a post, puddles.
//   cube        64x48, two frames: 0 still, 1 a strip of grille chrome flexed outward (the twitch).
//   cube_close  256x240 x3 frames, the last image: the cube filling the screen. 0 still, 1 the grille flexes,
//               2 one of her quad lamps glows from inside the crumpled metal.
import { Pix, bayer, hash2 } from '../lib/pix.mjs';

export const YARD = { groundY: 204, walkY: 206, chamber: [82, 206], chamberTop: 160, ramX: 60, boxX: 36, stackX: 214 };

const SKY = ['#2a2c3c', '#3c3a4c', '#5a4a58', '#7a5a60', '#a47064', '#c88a6a'];
// crumpled-metal strata: her colors folded over on themselves
const BANDS = ['#a8281e', '#c83a2a', '#7a1a14', '#a8281e', '#e6e2d6', '#a8281e', '#5a1210', '#c83a2a', '#8a8d94', '#a8281e', '#7a1a14', '#e6e2d6', '#a8281e', '#c83a2a'];
const LIP = { '#a8281e': '#e35042', '#c83a2a': '#ff7a5a', '#7a1a14': '#c83a2a', '#e6e2d6': '#ffffff', '#5a1210': '#a8281e', '#8a8d94': '#f0f2f4' };
const vn = (x, seed) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return (hash2(i, 0, seed) * (1 - u) + hash2(i + 1, 0, seed) * u) * 2 - 1; };
function metal(img, x0, y0, w, h, k, seed) {
  // block edges of uneven width: where the press sheared the layers against each other
  const edges = [0]; while (edges[edges.length - 1] < w) edges.push(edges[edges.length - 1] + Math.round((7 + hash2(edges.length, 1, seed) * 12) * k));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const col = edges.findIndex(e => e > x) - 1, shear = (hash2(col, 0, seed) - 0.5) * 6 * k;
    const warp = vn(x / (22 * k), seed) * 6 * k + vn(x / (7 * k), seed + 1) * 2.2 * k + vn(y / (9 * k), seed + 2) * 1.5 * k + shear;
    const v = (y + warp) / (5 * k), b = Math.floor(v), f = v - b;
    const base = BANDS[((b % BANDS.length) + BANDS.length) % BANDS.length];
    let c = base;
    if (f < 0.12) c = LIP[base] || base;                 // the lit lip of each fold
    else if (f > 0.86) c = '#140808';                    // the gap under it
    else if (f > 0.72 && bayer(x, y) < 0.5) c = '#2a1010';
    if (hash2(Math.floor(x / (5 * k)), Math.floor((y + warp) / (6 * k)), seed + 9) < 0.05) c = f > 0.5 ? '#0a0404' : '#2a1010';   // holes
    img.set(x0 + x, y0 + y, c);
  }
}

export function paintYard() {
  const img = new Pix(256, 240), gy = YARD.groundY;
  for (let y = 0; y < gy; y++) { const v = y / 130 * (SKY.length - 1), i = Math.min(SKY.length - 2, Math.floor(v)), f = v - i; for (let x = 0; x < 256; x++) img.set(x, y, bayer(x, y) < f ? SKY[i + 1] : SKY[i]); }
  // low clouds
  for (let i = 0; i < 9; i++) { const cx = hash2(i, 1, 91) * 256, cy = 30 + hash2(i, 2, 91) * 60, rx = 30 + hash2(i, 3, 91) * 40; img.ellipse(cx, cy, rx, 5, '#4a4454', (x, y) => bayer(x, y) < 0.6); }
  // far junk ridges and stacks of cubes in the haze
  for (let x = 0; x < 256; x++) { const h = 22 + Math.sin(x * 0.05) * 6 + hash2(x >> 3, 0, 92) * 10; img.vline(x, gy - 40 - h, gy - 30, '#4a3a48'); }
  for (let s = 0; s < 6; s++) { const sx = 10 + s * 44 + hash2(s, 0, 93) * 10; for (let r = 0; r < 3; r++) for (let c2 = 0; c2 < 2 - (r > 1); c2++) img.rect(sx + c2 * 13 + r * 6, gy - 44 - r * 10, 12, 9, r % 2 ? '#3a2e3a' : '#423240'); }
  // crane boom against the sky
  img.line(226, gy - 30, 170, 36, '#1e1a24'); img.line(229, gy - 30, 173, 36, '#1e1a24'); for (let t = 0; t < 1; t += 0.08) { const x = 226 - 56 * t, y = gy - 30 - (gy - 66) * t; img.line(x, y, x + 3, y - 8, '#1e1a24'); }
  img.vline(170, 36, 70, '#14121a'); img.rect(165, 70, 11, 6, '#14121a');                     // hook and magnet
  // chain-link fence
  for (let y = gy - 34; y < gy - 2; y++) for (let x = 0; x < 256; x++) if ((x + y) % 6 === 0 || (x - y + 600) % 6 === 0) if (bayer(x, y) < 0.5) img.set(x, y, '#5a5260');
  img.hline(0, 255, gy - 34, '#6a6270'); for (let x = 4; x < 256; x += 40) img.vline(x, gy - 38, gy - 1, '#3a343e');
  // near stack of cubes at the right, where hers will go
  for (let r = 0; r < 2; r++) for (let c2 = 0; c2 < 3 - r; c2++) { const x = YARD.stackX - 14 + c2 * 22 + r * 11, y = gy - 18 - r * 17; const t = new Pix(22, 17); metal(t, 0, 0, 22, 17, 0.6, 7 + r * 3 + c2); t.map((xx, yy, c) => bayer(xx, yy) < 0.55 ? '#2e2228' : undefined); img.blit(t, x, y); img.hline(x, x + 21, y, '#6a5a60'); }
  // dirt ground, ruts and puddles holding the sky
  for (let y = gy; y < 240; y++) for (let x = 0; x < 256; x++) { const k = (y - gy) / 36; img.set(x, y, bayer(x, y) < 0.3 + k * 0.4 ? '#2a2026' : '#3a2e30'); if (hash2(x >> 3, y, 94) < 0.05) img.set(x, y, '#4a3a38'); }
  for (const [px, py, rx] of [[34, 222, 14], [150, 230, 22], [226, 216, 12]]) img.ellipse(px, py, rx, 3, '#a47064', (x, y) => bayer(x, y) < 0.7);
  // the baler: ram housing, the open chamber, hydraulic lines
  const [c0, c1] = YARD.chamber, ct = YARD.chamberTop;
  img.rect(14, ct - 22, c0 - 14, gy - ct + 22, '#5a5e68'); img.rect(16, ct - 20, c0 - 18, 6, '#8a8d94'); img.hline(14, c0 - 1, ct - 22, '#aab0b8');
  for (let y = ct - 10; y < gy - 4; y += 9) img.rect(18, y, c0 - 22, 1, '#3a3e48');
  img.rect(20, ct - 34, 28, 12, '#c8a020'); img.hline(20, 47, ct - 34, '#f3d060');                 // hydraulic pack
  img.line(48, ct - 28, 70, ct - 28, '#1a1a1e'); img.line(48, ct - 26, 72, ct - 24, '#1a1a1e');
  img.rect(c0 - 4, ct, c1 - c0 + 8, gy - ct, '#2a2c34');                                              // chamber back wall
  for (let x = c0; x < c1; x += 12) img.vline(x, ct, gy - 1, '#3a3e48');
  img.rect(c0 - 4, ct - 2, 4, gy - ct + 2, '#8a8d94'); img.rect(c1, ct - 2, 6, gy - ct + 2, '#8a8d94');   // ends
  img.rect(c0 - 6, gy - 4, c1 - c0 + 14, 6, '#5a5e68'); img.hline(c0 - 6, c1 + 7, gy - 4, '#aab0b8');      // floor sill
  for (let x = c0; x < c1; x += 10) { img.set(x, ct - 1, '#f3c66e'); img.set(x + 1, ct - 1, '#f3c66e'); img.set(x + 5, ct - 1, '#14161c'); } // hazard edge
  // control box on its post
  img.vline(YARD.boxX, ct, gy - 1, '#3a3e48'); img.rect(YARD.boxX - 7, ct - 4, 14, 16, '#c8a020'); img.rect(YARD.boxX - 5, ct - 2, 10, 4, '#1a1a1e');
  img.rect(YARD.boxX - 4, ct + 4, 3, 3, '#2e8a4a'); img.rect(YARD.boxX + 1, ct + 4, 3, 3, '#a8281e');
  return img;
}

export function paintCube() {
  const W = 64, H = 48, img = new Pix(W * 2, H);
  for (let f = 0; f < 2; f++) {
    const o = f * W, t = new Pix(W, H);
    metal(t, 4, 10, 52, 36, 1, 3);                                                                   // front face
    for (let y = 2; y < 10; y++) for (let x = 4 + (10 - y); x < 56 + (10 - y) - 2; x++) t.set(x, y, bayer(x, y) < 0.5 ? '#c8a8a0' : '#a8281e'); // top, catching the dawn
    for (let y = 2; y < 46; y++) for (let x = 56; x < 62; x++) if (x - 56 < 10 - Math.max(0, 10 - y) && y < 46 - (x - 56) * 0) t.set(x, y, bayer(x, y) < 0.3 ? '#5a1a14' : '#2a1010'); // side, in shadow
    for (let x = 6; x < 54; x++) t.set(x, 46, '#100808');
    // a strip of grille chrome and a lamp pair caught in the fold
    const gyy = 30 - f;                                                                               // frame 1: the strip flexes up
    for (let i = 0; i < 18; i++) { t.set(12 + i, gyy + Math.round(Math.sin(i * 0.4) * (f ? 2 : 1)), '#f0f2f4'); t.set(12 + i, gyy + 2 + Math.round(Math.sin(i * 0.4)), '#8a8d94'); }
    t.ellipse(40, 22, 2, 2, '#c8c8cc'); t.ellipse(45, 23, 2, 2, '#c8c8cc'); t.set(40, 22, '#3a3a3a'); t.set(45, 23, '#3a3a3a');
    img.blit(t, o, 0);
  }
  return img;
}

export function paintCubeClose() {
  const img = new Pix(256 * 3, 240);
  for (let f = 0; f < 3; f++) {
    const t = new Pix(256, 240);
    for (let y = 0; y < 240; y++) for (let x = 0; x < 256; x++) t.set(x, y, y < 60 ? (bayer(x, y) < y / 60 ? '#7a5a60' : '#5a4a58') : bayer(x, y) < 0.5 ? '#2a2026' : '#1e161c');
    for (let s = 0; s < 4; s++) metal(t, s * 70 - 10, 64 + (s % 2) * 6, 58, 40, 1.2, 40 + s);                 // other cubes behind, darkened
    t.map((x, y, c) => (y > 60 && y < 112 && bayer(x, y) < 0.6 ? '#1a1218' : undefined));
    // her, filling the frame
    metal(t, 30, 74, 196, 150, 3, 11);
    for (let y = 56; y < 74; y++) for (let x = 30 + (74 - y); x < 226 + (74 - y) - 4; x++) t.set(x, y, bayer(x, y) < (y - 56) / 18 ? '#a8281e' : '#c8a8a0');
    for (let y = 56; y < 224; y++) for (let x = 226; x < 244; x++) if (x - 226 < Math.min(18, y - 56)) t.set(x, y, bayer(x, y) < 0.25 ? '#5a1a14' : '#24100e');
    for (let x = 30; x < 226; x++) { t.set(x, 224, '#0c0606'); t.set(x, 225, '#0c0606'); }
    // grille fragment: bent chrome bars across the lower left fold
    const lift = f === 1 ? 9 : 0;
    for (let b = 0; b < 4; b++) for (let i = 0; i < 84; i++) {
      const x = 48 + i, y = 166 + b * 7 + Math.round(Math.sin(i * 0.09 + b) * 5) - (i > 40 ? Math.round(lift * (i - 40) / 44) : 0);
      t.set(x, y, '#ffffff'); t.set(x, y + 1, '#c8ccd0'); t.set(x, y + 2, '#5a5e68'); t.set(x, y + 3, '#14161c');
    }
    // the lamp pair, pushed up into the metal on the right
    for (const [lx, ly] of [[166, 132], [188, 138]]) {
      t.ellipse(lx, ly, 10, 10, '#c8c8cc'); t.ellipse(lx, ly, 8, 8, '#3a3a3a'); t.ellipse(lx, ly, 7, 7, f === 2 ? '#fff3c2' : '#5a5e68');
      if (f === 2) { t.ellipse(lx, ly, 4, 4, '#ffffff'); t.ring(lx, ly, 11, 15, '#fff3c2'); t.map((x, y, c) => Math.hypot(x - lx, y - ly) < 26 && Math.hypot(x - lx, y - ly) > 15 && bayer(x, y) < 0.3 ? '#ffd890' : undefined); }
      t.line(lx - 6, ly - 5, lx - 2, ly + 1, '#a0a4a8');                                                // a crack across the lens
    }
    // a quarter of a whitewall, folded into the bottom corner
    t.ring(214, 222, 20, 34, '#1a1a1e'); t.ring(214, 222, 22, 27, '#e6e2d6'); t.ring(214, 222, 12, 20, '#c8c8cc'); t.ellipse(214, 222, 6, 6, '#8a8d94');
    for (let y = 224; y < 240; y++) for (let x = 170; x < 256; x++) t.set(x, y, bayer(x, y) < 0.5 ? '#2a2026' : '#1e161c');
    img.blit(t, f * 256, 0);
  }
  return img;
}
