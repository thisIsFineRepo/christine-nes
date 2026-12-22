// Chapter 2 ("Darnell's Auto Wrecking") art: part pickups, Darnell's yard at dusk, and the two backdrops for
// Christine's premonition (a service station at night, and a straight night road head-on). Original layouts.
import { Pix, bayer, hash2 } from '../lib/pix.mjs';
import { P } from '../lib/palette.mjs';
import { STATES } from './states.mjs';
import { paintSide } from './car-side.mjs';
import { text } from './garage.mjs';

// banded sky with ordered dither between bands (no smooth gradients)
function sky(img, y0, y1, bands) {
  for (let y = y0; y < y1; y++) {
    const t = ((y - y0) / (y1 - y0)) * (bands.length - 1), i = Math.floor(t), f = t - i;
    for (let x = 0; x < img.w; x++) img.set(x, y, bayer(x, y) < f ? bands[Math.min(bands.length - 1, i + 1)] : bands[i]);
  }
}
const stars = (img, y1, seed, n = 40, warm = false) => {
  for (let i = 0; i < n; i++) {
    const x = Math.floor(hash2(i, 0, seed) * img.w), y = Math.floor(hash2(i, 1, seed) * y1);
    img.set(x, y, hash2(i, 2, seed) < 0.2 ? P.white : warm ? '#87523e' : P.steelL);
  }
};

// ---------- pickups: 16x16 cells ----------
// 0 headlamp pod (two lamps in a chrome bezel), 1 grille section (horizontal bars + the gold V),
// 2 dog-dish hubcap, 3 pickup glint
export function paintProps() {
  const img = new Pix(64, 16);
  // headlamp pod
  img.rect(1, 5, 14, 7, P.chromeD); img.rect(2, 6, 12, 5, P.chrome); img.hline(2, 13, 5, P.chromeL);
  for (const cx of [5, 11]) { img.ellipse(cx, 8.5, 2.6, 2.6, P.chromeL); img.ellipse(cx, 8.5, 1.8, 1.8, P.lampM); img.set(cx - 1, 7, P.lamp); }
  img.outline(P.ink);
  // grille section
  for (let y = 5; y < 12; y++) for (let x = 17; x < 31; x++) img.set(x, y, y % 2 ? P.chromeD : (x + y) % 5 === 0 ? P.chromeL : P.chrome);
  img.set(23, 7, P.amberL); img.set(24, 8, P.amber); img.set(25, 7, P.amberL); img.set(24, 9, P.amberD); // the V
  img.hline(17, 30, 4, P.chromeL);
  // hubcap
  img.ellipse(40, 8, 6, 6, P.chromeD); img.ellipse(40, 8, 5, 5, P.chrome); img.ellipse(39, 7, 3, 3, P.chromeL); img.set(38, 6, P.white);
  img.ring(40, 8, 4.6, 5.2, P.steel);
  // pickup glint
  for (const [x, y, c] of [[56, 2, P.white], [56, 3, P.lamp], [56, 13, P.lamp], [56, 12, P.white], [50, 8, P.lamp], [62, 8, P.lamp], [56, 8, P.white], [55, 8, P.lamp], [57, 8, P.lamp], [56, 7, P.lamp], [56, 9, P.lamp]]) img.set(x, y, c);
  const o = new Pix(64, 16); o.blit(img, 0, 0); o.outline(P.ink); return o;
}

// ---------- Darnell's yard at dusk (256x240); the Fury limps in along ground y=206 ----------
export function paintExterior() {
  const img = new Pix(256, 240);
  sky(img, 0, 118, ['#0b0e19', '#171c35', '#344357', '#6a4a52', '#87523e', '#d6a04b']);
  stars(img, 40, 7, 26);
  // distant hills and power line
  for (let x = 0; x < 256; x++) { const h = 112 + Math.round(Math.sin(x * 0.03) * 4 + Math.sin(x * 0.11) * 2); for (let y = h; y < 192; y++) img.set(x, y, y < 124 ? '#0b0e19' : bayer(x, y) < 0.2 ? '#1a1e2a' : '#11151f'); }
  for (let x = 0; x < 256; x++) img.set(x, 60 + Math.round(((x - 128) / 128) ** 2 * 10), '#0b0e19');
  // the building: corrugated steel, flat roof, open bay with one bulb inside
  for (let y = 64; y < 200; y++) for (let x = 132; x < 256; x++) {
    let c = (x % 4 === 0) ? P.slate : (x % 4 === 1) ? P.steel : bayer(x, y) < 0.2 ? P.steel : '#3a4a5c';
    if (y < 68) c = y === 64 ? P.pale : P.ink;
    if (hash2(x >> 2, y >> 3, 3) < 0.08) c = P.rust;
    img.set(x, y, c);
  }
  for (let y = 112; y < 200; y++) for (let x = 156; x < 236; x++) {
    const e = Math.hypot((x - 196) / 46, (y - 126) / 40);
    img.set(x, y, e < 0.5 && bayer(x, y) < (0.5 - e) * 1.2 ? '#3a2e1e' : '#07080f');
  }
  img.rect(154, 108, 84, 4, P.ink); img.vline(156, 112, 199, P.ink); img.vline(235, 112, 199, P.ink);
  img.vline(196, 112, 118, P.slate); img.rect(194, 119, 5, 3, P.steel); img.set(196, 122, P.lamp); img.set(195, 122, P.lampM);
  text(img, "DARNELL'S", 140, 84, '#2f6a3e', 2, '#07080f');
  // yard sign on posts, a wreck chained on top ("AUTO WRECKING" on its door)
  for (const x of [30, 108]) { img.rect(x, 118, 3, 86, P.woodD); img.vline(x, 118, 203, P.wood); }
  for (let y = 118; y < 158; y++) for (let x = 10; x < 128; x++) {
    const edge = y === 118 || y === 157 || x === 10 || x === 127;
    img.set(x, y, edge ? P.ink : hash2(x >> 1, y >> 1, 9) < 0.06 ? P.ivoryD : bayer(x, y) < 0.15 ? P.ivoryS : P.ivory);
  }
  text(img, "DARNELL'S", 15, 121, (x, y) => (hash2(x, y, 4) < 0.1 ? P.ivoryD : '#2f6a3e'), 2, '#9b2a2a');
  text(img, 'AUTO WRECKING', 30, 138, '#9b2a2a', 1);
  text(img, 'DO IT YOURSELF', 27, 147, P.ink, 1);
  const wreck = paintSide(STATES.mangled);
  const blue = { [P.fury]: '#4a5a6a', [P.furyL]: '#6a7a8a', [P.furyD]: '#2e3a48', [P.furyK]: '#1a2028', [P.furyH]: '#8a9aaa', [P.ivory]: '#9a9a8a', [P.ivoryS]: '#6a6a5e' };
  const bh = Object.fromEntries(Object.entries(blue).map(([k, v]) => [parseInt(k.slice(1) + 'ff', 16) >>> 0, v]));
  wreck.map((x, y, c) => (c & 0xff ? bh[c] : undefined));
  img.blit(wreck.sub(4, 24, 120, 34), 6, 88);
  img.line(36, 118, 48, 112, P.steelL); img.line(104, 118, 92, 112, P.steelL); // chains
  // chain-link fence and junk silhouettes beyond it
  for (let x = 0; x < 132; x++) for (let y = 156; y < 192; y++) {
    if (y > 168 && hash2(x >> 3, 0, 5) < 0.6 && y > 172 - hash2(x >> 3, 1, 5) * 10) img.set(x, y, '#1a1e2a');
    if ((x + y) % 6 === 0 || (x - y) % 6 === 0) img.set(x, y, P.steel);
  }
  for (let x = 0; x < 132; x += 18) img.vline(x, 152, 192, P.steelL);
  img.hline(0, 131, 155, P.steelL);
  // dirt yard with ruts and oil
  for (let y = 192; y < 240; y++) for (let x = 0; x < 256; x++) {
    let c = bayer(x, y) < 0.3 ? '#4a3a2e' : '#3a2e26';
    if (Math.abs(y - 214) < 1.5 || Math.abs(y - 226) < 1.2) c = '#2a221c';
    if (hash2(x >> 3, y >> 2, 11) < 0.05) c = P.oil;
    if (hash2(x, y, 12) < 0.03) c = '#6a5a48';
    if (y === 192) c = '#2a221c';
    img.set(x, y, c);
  }
  return img;
}

// ---------- premonition 1: service station at night (the burning Fury passes left to right on y=200) ----------
export function paintStation() {
  const img = new Pix(256, 240);
  sky(img, 0, 140, ['#07080f', '#0b0e19', '#171c35', '#1b2142']);
  stars(img, 90, 21, 50);
  for (let x = 0; x < 256; x++) { const h = 128 + Math.round(Math.sin(x * 0.05 + 1) * 3); for (let y = h; y < 150; y++) img.set(x, y, '#07080f'); }
  // canopy on four posts, fluorescent tubes underneath, two pumps on an island
  for (let y = 92; y < 102; y++) for (let x = 60; x < 214; x++) img.set(x, y, y === 92 ? P.pale : y < 96 ? P.ivoryS : y === 101 ? P.ink : P.ivoryD);
  for (let x = 66; x < 210; x += 24) img.hline(x, x + 14, 102, '#bbd4ba');
  for (const x of [68, 204]) img.rect(x, 103, 3, 46, P.steel);
  for (let y = 103; y < 150; y++) for (let x = 60; x < 214; x++) if (bayer(x, y) < (1 - (y - 103) / 47) * 0.25 && !img.alpha(x, y)) img.set(x, y, '#2a3a3e');
  img.rect(96, 148, 84, 4, P.concrete);
  for (const x of [108, 152]) { img.rect(x, 124, 14, 24, P.red); img.rect(x + 2, 127, 10, 6, P.ink); img.set(x + 4, 129, P.amberL); img.set(x + 7, 129, P.amberL); img.rect(x, 124, 14, 2, P.redL); }
  // pole sign: a plain, unbranded GAS sign
  img.rect(232, 70, 3, 80, P.steel); img.rect(220, 52, 28, 18, P.ink); img.rect(221, 53, 26, 16, '#bbd4ba');
  text(img, 'GAS', 225, 57, P.ink, 1);
  // forecourt + road
  for (let y = 150; y < 240; y++) for (let x = 0; x < 256; x++) {
    let c = y < 174 ? (bayer(x, y) < 0.3 ? P.concreteD : '#2a2c30') : bayer(x, y) < 0.2 ? P.asphaltL : P.asphalt;
    if (y === 174) c = P.concrete;
    if (Math.abs(y - 214) < 1 && (x % 28) < 14) c = P.line;
    if (hash2(x >> 3, y >> 2, 31) < 0.04) c = '#1b2533';
    img.set(x, y, c);
  }
  return img;
}

// ---------- premonition 2: the straight night road, head-on; vanishing point (128, 104) ----------
export function paintRoadAhead() {
  const img = new Pix(256, 240);
  sky(img, 0, 104, ['#07080f', '#0b0e19', '#171c35', '#2a2236']);
  stars(img, 70, 33, 60, true);
  const VX = 128, VY = 104;
  for (let y = VY; y < 240; y++) {
    const k = (y - VY) / (240 - VY), half = 4 + k * 150;
    for (let x = 0; x < 256; x++) {
      const d = Math.abs(x - VX);
      let c = bayer(x, y) < 0.25 ? '#141a12' : '#0e120c'; // dark fields
      if (d < half) c = bayer(x, y) < 0.15 ? P.asphaltL : P.asphalt;
      if (d < half && d > half - 1 - k * 3) c = P.concrete; // edge line
      const z = 1 / Math.max(0.02, k); // depth for dashed centre line
      if (d < 0.6 + k * 3 && Math.floor(z * 3) % 2 === 0) c = P.line;
      img.set(x, y, c);
    }
  }
  // telephone poles receding on the left
  for (let i = 0; i < 6; i++) {
    const k = 0.15 + i * 0.16, y = VY + k * 136, x = VX - (4 + k * 150) - 10 - k * 30, h = 8 + k * 90;
    img.rect(Math.round(x), Math.round(y - h), Math.max(1, Math.round(k * 4)), Math.round(h), '#1a1418');
    img.hline(Math.round(x - k * 10), Math.round(x + k * 12), Math.round(y - h + 2), '#1a1418');
  }
  for (let x = 0; x < 256; x++) img.set(x, VY, '#07080f');
  return img;
}
