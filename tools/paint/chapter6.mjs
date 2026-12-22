// Chapter 6, "Night Vengeance": the street and the loading dock where she runs Moochie down.
//   alley      512x240 scrolling night street: a closed bakery and a hardware store under a buzzing streetlamp,
//              then a brick warehouse whose loading bay is too low and too narrow for a '58 Fury.
//   alley_fg   the bay's brick jambs and steel lintel, drawn in front of her so she visibly forces in under it.
// Moochie is a sprite; the crush is the damage model; the moment of contact is a white cut.
import { Pix, bayer, hash2 } from '../lib/pix.mjs';
import { text } from './garage.mjs';

export const ALLEY = { w: 512, groundY: 204, walkY: 206, bayX0: 418, bayX1: 500, lintelY: 182, deadEnd: 492, lampX: 150 };

const brick = (x, y, base, mortar, dark) => {
  const row = y >> 2, off = (row & 1) * 4;
  if ((y & 3) === 0 || ((x + off) & 7) === 0) return mortar;
  return hash2((x + off) >> 3, row, 61) < 0.25 ? dark : base;
};

export function paintAlley() {
  const W = ALLEY.w, img = new Pix(W, 240), gy = ALLEY.groundY;
  // night sky, a haze of town light low down
  for (let y = 0; y < 120; y++) for (let x = 0; x < W; x++) img.set(x, y, bayer(x, y) < y / 240 ? '#1c2440' : '#0c1024');
  for (let i = 0; i < 40; i++) img.set(Math.floor(hash2(i, 1, 62) * W), Math.floor(hash2(i, 2, 62) * 60), '#8592a8');
  // left: a closed bakery, then a hardware store, brick with dark plate glass and painted signs
  const shop = (x0, x1, top, base, sign, signCol) => {
    for (let y = top; y < gy; y++) for (let x = x0; x < x1; x++) img.set(x, y, brick(x, y, base, '#2a1e1c', '#4a2a24'));
    img.rect(x0, top - 3, x1 - x0, 3, '#3a2e2a');
    for (let x = x0 + 8; x < x1 - 30; x += 34) { img.rect(x, top + 14, 22, 18, '#14161e'); img.rect(x + 1, top + 15, 20, 16, bayer(x, top) < 0.5 ? '#1c2232' : '#181c2a'); }
    img.rect(x0 + 6, gy - 46, x1 - x0 - 12, 40, '#14161e');                                       // shop window
    for (let y = gy - 45; y < gy - 7; y++) for (let x = x0 + 7; x < x1 - 7; x++) if (bayer(x, y) < 0.12) img.set(x, y, '#2a3048');
    img.rect(x0 + 8, gy - 60, x1 - x0 - 16, 11, '#1a1410'); text(img, sign, x0 + 12, gy - 58, signCol);
  };
  shop(0, 120, 60, '#6a3a30', 'BAKERY', '#d8c08a');
  shop(124, 250, 70, '#5a3a32', 'HARDWARE', '#c8c6bc');
  // a gap, then the warehouse: taller, darker brick, painted name, the loading bay on the right
  for (let y = 40; y < gy; y++) for (let x = 262; x < W; x++) img.set(x, y, brick(x, y, '#4a2c28', '#22161a', '#3a2220'));
  img.rect(262, 37, W - 262, 3, '#2a1e1c');
  img.rect(378, 52, 120, 13, '#22161a'); text(img, 'DECATUR WHOLESALE', 382, 55, '#a89c80');
  for (let x = 290; x < 400; x += 26) { img.rect(x, 80, 14, 20, '#101218'); img.rect(x, 108, 14, 20, '#101218'); }
  // the loading bay: a black throat, a concrete dock lip, a hanging chain
  const { bayX0, bayX1, lintelY } = ALLEY;
  for (let y = lintelY; y < gy; y++) for (let x = bayX0; x < bayX1; x++) img.set(x, y, bayer(x, y) < 0.06 ? '#1c1e26' : '#07080c');
  for (let x = bayX0; x < bayX1; x++) for (let y = gy - 10; y < gy; y++) img.set(x, y, y === gy - 10 ? '#8a8d94' : bayer(x, y) < 0.3 ? '#4a4e58' : '#3a3e48');
  for (let y = lintelY; y < lintelY + 20; y += 2) img.set(470, y, '#5a5e68');
  // the gaps between buildings (dark)
  for (let y = 60; y < gy; y++) for (const [x0, x1] of [[120, 124], [250, 262]]) for (let x = x0; x < x1; x++) if (y >= 120 || x >= 250) img.set(x, y, '#07080c');
  // sidewalk and road, wet from earlier rain; a storm drain
  for (let y = gy; y < 240; y++) for (let x = 0; x < W; x++) {
    let c = y < gy + 4 ? (y === gy ? '#8a8d94' : '#5a5e68') : hash2(x >> 1, y >> 1, 63) < 0.5 ? '#1c1e26' : '#24262e';
    if (y > gy + 18 && y < gy + 20 && x % 24 < 12) c = '#8a7a4a';            // faded centre line
    img.set(x, y, c);
  }
  img.rect(212, gy + 1, 14, 3, '#07080c');
  // the streetlamp, its pool on the pavement
  const lx = ALLEY.lampX; img.rect(lx, 70, 2, gy - 70, '#3a3e48'); img.rect(lx - 10, 68, 14, 3, '#3a3e48'); img.rect(lx - 12, 71, 8, 2, '#fff3c2');
  for (let y = 74; y < 240; y++) for (let x = lx - 70; x < lx + 60; x++) {
    const k = (y - 74) / 166, hw = 8 + k * 60, d = Math.abs(x - (lx - 8)) / hw;
    if (d < 1 && bayer(x, y) < (1 - d) * 0.22 * (y > gy ? 1.3 : 0.6)) img.set(x, y, y > gy ? '#8a7a4a' : '#3a3424');
  }
  return img;
}

// foreground: the covered dock seen from the side: a low concrete slab running to the dead-end wall, held up at
// its mouth by one pillar. She drives in under it from the left and the slab takes her roof.
export function paintAlleyFg() {
  const img = new Pix(ALLEY.w, 240), { bayX0, lintelY, groundY } = ALLEY;
  for (let x = bayX0 - 6; x < ALLEY.w; x++) for (let y = lintelY - 14; y < lintelY; y++)
    img.set(x, y, y === lintelY - 1 ? '#2a2c34' : y === lintelY - 14 ? '#8a8d94' : bayer(x, y) < 0.2 ? '#5a5e68' : '#4a4e58');
  for (let x = bayX0; x < ALLEY.w; x += 14) img.set(x, lintelY - 7, '#2a2c34');                       // form-board seams
  for (let y = lintelY; y < groundY; y++) for (let x = bayX0 - 6; x < bayX0; x++)                    // the pillar, hazard-striped low down
    img.set(x, y, y > groundY - 26 && y < groundY - 6 ? (((x + y) >> 2) & 1 ? '#f3c66e' : '#14161c') : x === bayX0 - 6 ? '#8a8d94' : '#5a5e68');
  text(img, 'CLEARANCE 4 FT', bayX0 + 8, lintelY - 11, '#f3c66e');
  return img;
}
