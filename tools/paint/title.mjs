// Title-screen art: Christine head-on (1958 Plymouth Fury, from References/Vehicle/02-fury-front), menacing by
// lamps and shadow only (no cartoon face), hand-shaded CHRISTINE lettering, and the dark garage she emerges from.
import { Pix, hash2, bayer } from '../lib/pix.mjs';
import { P } from '../lib/palette.mjs';
import { GLYPHS } from './font.mjs';

export const FRONT = { w: 144, h: 80, cx: 72, groundY: 77 };

// Measured from the front reference at 1/4 scale: roof y2-4, windshield y5-21, hood/fenders y21-41,
// quad lamps in chrome pods centred y37 (d=40 and d=51), full-width horizontal grille y41-52 with the gold V,
// heavy wraparound bumper y48-63 with bullet guards, yellow California plate, tyres y63-77.
export function paintFront({ lit = false } = {}) {
  const W = 144, H = 80, C = 72;
  const img = new Pix(W, H);
  const L = new Pix(W, H);
  const put = (x, y, c) => { img.set(x, y, c); img.set(W - 1 - x, y, c); };
  for (let x = 0; x < C; x++) {
    const d = C - 1 - x + 0.5;                                     // distance from centre line
    // white roof
    if (d <= 34) for (let y = 2; y <= 4; y++) { if (d > 33 && y === 2) continue; put(x, y, y === 2 ? P.white : y === 3 ? P.ivory : P.ivoryS); }
    // wraparound windshield, chrome frame
    for (let y = 5; y <= 21; y++) {
      const hw = 35 + (y - 5) * (6 / 16);
      if (d > hw + 1) continue;
      let c = d > hw ? P.chromeL : P.glass;
      if (c === P.glass) {
        if (y === 5) c = P.chromeL;
        else if ((x * 2 + y) % 29 < 2 && y < 18) c = P.glassL;
        else if (y > 15 && d > 8 && d < 30) c = P.glassK;          // dash shadow
        if (d < 2 && y >= 6 && y <= 8) c = P.ink;                  // mirror stalk
        if (d < 4 && y === 8) c = P.chromeD;
        if (y >= 13 && y <= 18 && Math.abs(Math.hypot(d - 20, y - 17) - 3.5) < 0.8) c = P.glassK; // steering wheel rim
      }
      put(x, y, c);
    }
    // hood, cowl and fenders
    for (let y = 21; y <= 52; y++) {
      const hw = y < 27 ? 44 + (y - 21) * 3 : 62;
      if (d > hw) continue;
      let c = y === 21 ? P.chromeL : y < 24 ? P.furyL : y < 32 ? P.fury : y < 44 ? P.furyD : P.furyK;
      if (y >= 24 && y < 31 && d < 30 && (d + y) % 9 === 0) c = P.furyL;   // soft hood reflections
      if (y === 30 && d > 31 && d < 61) c = P.furyH;                       // fender crown over the lamp pods
      if (d > 60) c = P.furyD;
      if (y === 35 && d < 9) c = d < 1 ? P.chromeL : P.chrome;            // hood script bar (no lettering)
      put(x, y, c);
    }
    // full-width horizontal grille
    for (let y = 41; y <= 52; y++) if (d <= 57) {
      let c = y % 2 ? P.chrome : P.ink;
      if (y === 41) c = P.chromeL; else if (y === 52) c = P.chromeD;
      if (y % 2 && Math.floor(d) % 6 === 0) c = P.chromeD;                 // vertical division bars
      if (d > 56) c = P.chromeD;
      if (d < 5 && y >= 42 && y <= 47) {                                   // gold V emblem
        const vy = y - 42, arm = Math.abs(d - (4 - vy * 0.75));
        if (arm < 1 || (vy >= 4 && d < 1.2)) c = vy < 2 ? P.amberL : P.amber;
      }
      put(x, y, c);
    }
    // bumper: heavy chrome, wraps the corners, lower opening frames the plate
    for (let y = 48; y <= 63; y++) {
      const hw = y < 55 ? 62 : 62 - (y - 55) * 0.8;
      if (d > hw) continue;
      const upper = y <= 53, inner = d < 30 && y >= 56;
      if (inner && y < 62) { put(x, y, y % 2 ? P.chromeD : P.ink); continue; }          // lower grille
      if (!upper && !inner && y > 57 && d < 40) continue;
      const c = y === 48 || y === 49 ? P.chromeL : y === 50 ? P.white : y <= 52 ? P.chrome : y <= 55 ? P.chromeD : y === 62 ? P.chromeL : P.chrome;
      put(x, y, c);
    }
    // yellow California plate (marks only — not legible text)
    if (d <= 9) for (let y = 56; y <= 62; y++) {
      let c = y === 56 || y === 62 || d > 8.5 ? P.amberD : P.amber;
      if (y >= 58 && y <= 60 && d > 1 && d < 8 && Math.floor(d * 1.3) % 3 !== 0 && !(y === 59 && Math.floor(d) % 2)) c = P.ink;
      put(x, y, c);
    }
    // tyres under the bumper
    if (d >= 41 && d <= 56) for (let y = 62; y <= 77; y++) {
      const e = Math.hypot((d - 48.5) / 7.5, (y - 70) / 8);
      if (e <= 1) put(x, y, e > 0.85 && y < 67 ? P.tireL : (d > 54 ? P.wall : P.tire));
    }
  }
  // bullet guards rising from the bumper
  for (const s of [-1, 1]) img.ellipse(C + s * 30 - (s > 0 ? 1 : 0), 52, 3.5, 4, (x, y, dx, dy) => (dx + dy < -0.6 ? P.white : dx + dy < 0 ? P.chromeL : dx + dy > 0.8 ? P.chromeD : P.chrome));
  // quad lamps: two per side in chrome pods, brow shadow above
  for (const s of [-1, 1]) {
    const pc = C + s * 45.5 - (s > 0 ? 1 : 0);
    img.ellipse(pc, 37, 13, 7, (x, y, dx, dy) => (dy < -0.6 ? P.chromeL : dy > 0.6 ? P.chromeD : P.chrome));    // pod bezel
    for (let x = Math.floor(pc - 12); x <= pc + 12; x++) { img.set(x, 29, P.furyK); img.set(x, 30, P.furyD); }   // hooded brow
    for (const off of [-5.5, 5.5]) {
      const cx = pc + off, r = 4.6;
      img.ellipse(cx, 37, r + 0.8, r + 0.8, P.chromeL);
      img.ellipse(cx, 37, r, r, (x, y, dx, dy) => (dx * dx + dy * dy < 0.12 && dx < 0 && dy < 0 ? P.glassH : dy < -0.35 ? P.lampD : P.glassK));
      L.ellipse(cx, 37, r, r, (x, y, dx, dy) => (dx * dx + dy * dy < 0.35 ? P.white : P.lamp));
      L.ring(cx, 37, r, r + 1.6, '#fff3c299');
    }
  }
  // fender mirrors + the long whip antenna on the driver's side
  for (const s of [-1, 1]) { const mx = C + s * 46; img.ellipse(mx, 19, 2, 1.6, P.chromeL); img.set(mx, 21, P.chrome); img.set(mx, 20, P.chromeD); }
  img.line(C - 50, 20, C - 52, 0, P.chrome);
  img.outline(P.ink);
  return lit ? L : img;
}

// Hand-shaded title lettering on the 5x7 grid at 4x: chrome crown, deep Fury red, hard bevels.
export function paintTitleWord(word = 'CHRISTINE', k = 4) {
  const gw = 5 * k, gh = 7 * k, gap = 5;
  const W = word.length * (gw + gap) - gap + 6, H = gh + 12;
  const img = new Pix(W, H);
  const solid = (x, y) => raw(x, y) || raw(x - 1, y) || raw(x - 2, y);
  const raw = (x, y) => {
    const i = Math.floor(x / (gw + gap));
    const lx = x - i * (gw + gap), ch = word[i];
    if (!ch || lx < 0 || lx >= gw || y < 0 || y >= gh) return false;
    const g = GLYPHS[ch]; const gx = Math.floor(lx / k), gy = Math.floor(y / k);
    if (g[gy][gx] !== '1') return false;
    // chamfer outer corners of each cell so letters feel drawn, not scaled
    const sx = lx % k, sy = y % k;
    const up = gy > 0 && g[gy - 1][gx] === '1', dn = gy < 6 && g[gy + 1][gx] === '1';
    const lf = gx > 0 && g[gy][gx - 1] === '1', rt = gx < 4 && g[gy][gx + 1] === '1';
    if (!up && !lf && sx + sy < 1) return false;
    if (!up && !rt && (k - 1 - sx) + sy < 1) return false;
    if (!dn && !lf && sx + (k - 1 - sy) < 1) return false;
    if (!dn && !rt && (k - 1 - sx) + (k - 1 - sy) < 1) return false;
    return true;
  };
  for (let y = 0; y < gh; y++) for (let x = 0; x < W; x++) {
    if (!solid(x, y)) continue;
    const t = y / gh;
    let c = t < 0.1 ? P.white : t < 0.22 ? P.chromeL : t < 0.36 ? P.chrome : t < 0.42 ? P.furyK : t < 0.56 ? P.furyH : t < 0.78 ? P.furyL : P.fury;
    if (!solid(x - 1, y) || !solid(x, y - 1)) c = t < 0.4 ? P.white : P.furyH;    // lit bevel
    if (!solid(x + 1, y) || !solid(x, y + 1)) c = t < 0.4 ? P.chromeD : P.furyD;  // shade bevel
    img.set(x + 2, y + 2, c);
  }
  img.outline(P.ink);
  // hard drop shadow
  const out = new Pix(W + 2, H + 2);
  const sh = img.clone(); sh.map((x, y, c) => (c & 0xff ? P.night : undefined));
  out.blit(sh, 2, 2); out.blit(img, 0, 0);
  return out;
}

export function paintTitleBackdrop() {
  const W = 256, H = 240;
  const img = new Pix(W, H, P.ink);
  // corrugated back wall, barely there
  for (let y = 0; y < 150; y++) for (let x = 0; x < W; x++) {
    const rib = x % 8;
    const v = 0.12 + 0.18 * Math.max(0, 1 - Math.hypot((x - 128) / 150, (y - 120) / 110));
    if (bayer(x, y) < v) img.set(x, y, rib === 0 ? P.night : rib < 3 ? P.indigo : P.night);
    if (rib === 1 && bayer(x, y) < v * 1.6) img.set(x, y, P.slate);
  }
  // floor with expansion joints receding
  for (let y = 150; y < H; y++) for (let x = 0; x < W; x++) {
    const t = (y - 150) / 90;
    let c = bayer(x, y) < 0.25 + t * 0.2 ? P.night : P.ink;
    if ((y - 150) % Math.max(4, Math.round(6 + t * 18)) === 0 && bayer(x, y) < 0.6) c = P.indigo;
    img.set(x, y, c);
  }
  for (let i = -6; i <= 6; i++) img.line(128 + i * 6, 150, 128 + i * 60, 240, P.indigo);
  // one caged bulb hanging over the bay, its cone falling on the floor
  img.vline(128, 0, 14, P.slate);
  img.ellipse(128, 17, 3, 2.5, P.lampM); img.set(127, 16, P.lamp); img.set(128, 16, P.white);
  for (let y = 20; y < 236; y++) for (let x = 0; x < W; x++) {
    const hw = 4 + (y - 20) * 0.42, d = Math.abs(x - 128) / hw;
    if (d < 1 && bayer(x, y) < (1 - d) * 0.16 * (1 - (y - 20) / 260)) img.set(x, y, y > 150 ? P.slate : P.indigo);
  }
  // oil stains
  img.ellipse(60, 200, 18, 4, (x, y) => (bayer(x, y) < 0.5 ? P.ink : undefined) || P.ink);
  img.ellipse(200, 222, 24, 5, P.ink);
  return img;
}
