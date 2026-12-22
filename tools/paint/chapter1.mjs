// Prologue (Detroit, 1957) and Chapter 1 ("The Girl With Four Headlights") art: the Plymouth assembly
// line by day and after the shift, the buckskin-beige 1958 Furies she rolls out among, Rockbridge High's
// parking lot in late-summer sun, George LeBay's yard, Dennis's car, and the chapter's pickups.
// Original layouts painted from code; the reference stills are only consulted for period vocabulary.
import { Pix, bayer, hash2 } from '../lib/pix.mjs';
import { P } from '../lib/palette.mjs';
import { STATES } from './states.mjs';
import { paintSide } from './car-side.mjs';
import { text } from './garage.mjs';

const hex = c => (parseInt(c.slice(1) + 'ff', 16) >>> 0);
function remap(img, table) { const t = Object.fromEntries(Object.entries(table).map(([k, v]) => [hex(k), v])); img.map((x, y, c) => (c & 0xff ? t[c] : undefined)); return img; }
function sky(img, y0, y1, bands) {
  for (let y = y0; y < y1; y++) {
    const t = ((y - y0) / Math.max(1, y1 - y0)) * (bands.length - 1), i = Math.floor(t), f = t - i;
    for (let x = 0; x < img.w; x++) img.set(x, y, bayer(x, y) < f ? bands[Math.min(bands.length - 1, i + 1)] : bands[i]);
  }
}

// Every 1958 Fury left the line in Buckskin Beige with gold anodized trim. Christine is the one that didn't.
export const BEIGE = {
  [P.furyK]: '#3a2e22', [P.furyD]: '#7a6648', [P.fury]: '#b8a07a', [P.furyL]: '#d6c29a', [P.furyH]: '#efe2c0',
  [P.ivory]: '#e2d4b2', [P.ivoryS]: '#b8a47e', [P.ivoryD]: '#8a7656',
  [P.insertD]: '#8a6a24', [P.insert]: '#c8a040', [P.insertL]: '#f0d070',
};
export const paintBeigeFury = (mod = img => img) => remap(mod(paintSide(STATES.pristine)), BEIGE);

// ---------- Detroit, 1957: the line. Cars roll left to right on a wood-block conveyor; ground y = 190 ----------
export function paintFactory({ night = false } = {}) {
  const img = new Pix(256, 240);
  const haze = night ? ['#07080f', '#0b0e19', '#171c35'] : ['#5a4a3a', '#8a7050', '#c8a46a', '#e8cc90'];
  // sawtooth roof: dark trusses, skylights glowing with dusty daylight
  for (let y = 0; y < 44; y++) for (let x = 0; x < 256; x++) {
    const tooth = (x % 64), roofY = 8 + Math.round(tooth * 0.42);
    let c = night ? '#0b0e19' : '#2a2420';
    if (y < roofY && tooth > 4) c = night ? '#171c35' : (bayer(x, y) < 0.5 ? '#c8a46a' : '#e8cc90');
    if (y === roofY || tooth < 3) c = P.ink;
    if (y === 43 || y === 42) c = P.ink;
    if (y > roofY && (x + y) % 9 === 0) c = night ? '#1b2142' : '#4a3e30'; // truss lattice
    img.set(x, y, c);
  }
  // back wall: tall factory windows in brick, hazy light, parts shelving below
  for (let y = 44; y < 150; y++) for (let x = 0; x < 256; x++) {
    const brick = ((y >> 2) + ((x + ((y >> 2) & 1) * 4) >> 3)) & 1;
    let c = night ? (brick ? '#141420' : '#101018') : (brick ? '#6a4a3a' : '#5e4234');
    if ((y & 3) === 0) c = night ? '#0b0b12' : '#4a3428';
    const wx = x % 52;
    if (wx > 8 && wx < 44 && y > 50 && y < 112) {
      const t = (y - 50) / 62;
      c = night ? (bayer(x, y) < 0.15 ? '#1b2142' : '#0b0e19') : bayer(x, y) < t ? haze[1] : bayer(x, y) < 0.7 ? haze[3] : haze[2];
      if (wx % 9 === 8 || (y - 50) % 12 === 0) c = night ? '#07080f' : '#4a3e30'; // mullions
    }
    img.set(x, y, c);
  }
  // shelving with parts crates
  for (let s = 0; s < 4; s++) {
    const x0 = 6 + s * 66;
    for (const sy of [118, 132]) {
      img.rect(x0, sy, 40, 2, night ? '#1a1e2a' : '#3a3e46');
      for (let b = 0; b < 4; b++) {
        const bw = 7 + Math.floor(hash2(s, b, sy) * 4), bx = x0 + 2 + b * 10;
        img.rect(bx, sy - 8, bw, 8, night ? '#1e1a16' : hash2(s, b, 3) < 0.5 ? '#a88a5a' : '#8a6c44');
        img.hline(bx, bx + bw - 1, sy - 8, night ? '#2a241e' : '#c8a46a');
      }
    }
    img.vline(x0, 104, 149, night ? '#1a1e2a' : '#3a3e46'); img.vline(x0 + 39, 104, 149, night ? '#1a1e2a' : '#3a3e46');
  }
  // dusty light shafts from the skylights (day only)
  if (!night) for (let y = 44; y < 190; y++) for (let x = 0; x < 256; x++) {
    const sx = (x - (y - 44) * 0.35) % 64;
    if (sx > 20 && sx < 34 && bayer(x, y) < 0.16 * (1 - (y - 44) / 146)) img.set(x, y, '#e8cc90');
  }
  // hanging lamps with enamel shades
  for (const lx of [40, 128, 216]) {
    img.vline(lx, 44, 58, P.ink);
    img.poly([[lx - 8, 64], [lx - 3, 58], [lx + 3, 58], [lx + 8, 64]], night ? '#1a2a2a' : '#2f6a4e');
    img.hline(lx - 8, lx + 8, 64, P.ink);
    img.set(lx, 65, night ? P.slate : P.lamp); img.set(lx - 1, 65, night ? P.slate : P.lampM); img.set(lx + 1, 65, night ? P.slate : P.lampM);
  }
  // the line: raised wood-block conveyor with steel rails and a yellow safety stripe
  for (let y = 150; y < 240; y++) for (let x = 0; x < 256; x++) {
    let c;
    if (y < 168) c = night ? '#0e1016' : (bayer(x, y) < 0.3 ? '#5a4a3a' : '#4a3c30');         // back floor
    else if (y < 194) {                                                                  // wood blocks
      const bx = (x + ((y >> 2) & 1) * 3) % 6, by = y & 3;
      c = night ? (bx === 0 || by === 0 ? '#100c0a' : '#1e1612') : bx === 0 || by === 0 ? '#3a2618' : hash2(x >> 2, y >> 2, 41) < 0.3 ? '#6a4628' : '#7a5232';
      if (y === 168 || y === 193) c = night ? '#2a3040' : '#9aa0a8';                      // rails
    } else if (y < 198) c = night ? '#1a1812' : (y === 195 ? '#d8b030' : '#a08020');      // safety stripe
    else c = night ? (bayer(x, y) < 0.2 ? '#14161c' : '#0e1014') : (bayer(x, y) < 0.25 ? '#6a645a' : '#5a5448');
    if (y > 198 && hash2(x >> 3, y >> 2, 43) < 0.04) c = night ? '#07080f' : P.oil;
    img.set(x, y, c);
  }
  return img;
}

// ---------- Rockbridge High, late-summer afternoon: brick school, palms, the student lot; ground y = 206 ----------
export function paintSchool() {
  const img = new Pix(256, 240);
  sky(img, 0, 90, ['#6a9ab8', '#8ab4cc', '#b8d0d8', '#e8dcb8']);
  for (let i = 0; i < 4; i++) { const cx = 30 + i * 70, cy = 20 + (i % 2) * 12; for (let x = -18; x < 18; x++) for (let y = -4; y < 4; y++) if (Math.hypot(x / 18, y / 4) < 1 && bayer(cx + x, cy + y) < 0.5) img.set(cx + x, cy + y, '#efede4'); }
  sky(img, 90, 172, ['#e8dcb8', '#efe6c8']);
  // distant hills, then sycamores and a hedge line behind the lot
  for (let x = 0; x < 256; x++) { const h = 78 + Math.round(Math.sin(x * 0.04) * 5 + Math.sin(x * 0.13) * 2); for (let y = h; y < 172; y++) img.set(x, y, y < 112 ? (bayer(x, y) < 0.3 ? '#8a9a7a' : '#7a8a6a') : bayer(x, y) < 0.3 ? '#9aa888' : '#8a9a7a'); }
  for (let x = 160; x < 256; x++) { const top = 118 + Math.round(Math.sin(x * 0.09) * 6 + Math.sin(x * 0.31) * 3); for (let y = top; y < 172; y++) { const n = hash2(x >> 2, y >> 2, 53); img.set(x, y, n < 0.3 ? '#2e5a2a' : n < 0.75 ? '#3e6a34' : '#5a8a44'); } }
  for (let x = 160; x < 256; x++) for (let y = 150; y < 172; y++) if ((x + y) % 5 === 0 || (x - y) % 5 === 0) img.set(x, y, '#9aa0a8');
  img.hline(160, 255, 149, '#b4b8bc'); for (let x = 164; x < 256; x += 24) img.vline(x, 149, 171, '#6a6e74');
  // the school: two storeys of warm brick, a white entablature with the name, rows of windows
  for (let y = 56; y < 172; y++) for (let x = 0; x < 168; x++) {
    const brick = ((y >> 2) + ((x + ((y >> 2) & 1) * 4) >> 3)) & 1;
    let c = brick ? '#a8583a' : '#9a4e34'; if ((y & 3) === 0) c = '#7a3e2a';
    const wx = x % 28, wy = y < 112 ? y - 80 : y - 124;
    if (wx > 5 && wx < 22 && wy >= 0 && wy < 22) c = wy === 0 || wx === 6 || wx === 21 ? '#efede4' : wx === 13 || wy === 11 ? '#c8c6bc' : bayer(x, y) < 0.2 ? '#8ab4cc' : '#2a3a4e';
    if (y >= 56 && y < 74) c = y === 56 || y === 73 ? '#9a9890' : bayer(x, y) < 0.15 ? '#d8d4c8' : '#e6e2d6';
    img.set(x, y, c);
  }
  text(img, 'ROCKBRIDGE HIGH SCHOOL', 8, 62, '#3a2e28', 1);
  // entrance: steps and doors at the left
  img.rect(16, 136, 40, 36, '#3a2a22'); img.rect(18, 138, 17, 34, '#6a4a30'); img.rect(37, 138, 17, 34, '#6a4a30');
  img.rect(24, 146, 5, 8, '#8ab4cc'); img.rect(43, 146, 5, 8, '#8ab4cc');
  for (let i = 0; i < 4; i++) img.rect(10 - i * 2, 172 + i * 3, 52 + i * 4, 3, i % 2 ? '#c8c6bc' : '#b4b2a8');
  // palms
  for (const [px, ph] of [[176, 70], [232, 56]]) {
    for (let y = 0; y < ph; y++) { const x = px + Math.round(Math.sin(y * 0.05) * 2); img.set(x, 200 - y, '#6a5a44'); img.set(x + 1, 200 - y, y % 4 ? '#8a7656' : '#5a4a36'); }
    const tx = px + Math.round(Math.sin(ph * 0.05) * 2), ty = 200 - ph;
    for (let f = 0; f < 9; f++) { const a = (f / 9) * Math.PI * 2; for (let r = 0; r < 18; r++) { const x = tx + Math.round(Math.cos(a) * r), y = ty + Math.round(Math.sin(a) * r * 0.5 + r * r * 0.03); img.set(x, y, r % 3 ? '#4a7a3a' : '#2e5a2a'); img.set(x, y + 1, '#2e5a2a'); } }
  }
  // lot: sun-bleached asphalt with painted bays, a curb, a strip of lawn
  for (let y = 172; y < 240; y++) for (let x = 0; x < 256; x++) {
    let c = y < 182 ? (bayer(x, y) < 0.4 ? '#6a9a4a' : '#5a8a3e') : y < 186 ? '#c8c6bc' : bayer(x, y) < 0.25 ? '#7a7a74' : '#6a6a64';
    if (y > 190 && (x % 64) === 0) c = '#e6e2d6';
    if (y === 186) c = '#9a9890';
    if (hash2(x >> 3, y >> 2, 51) < 0.03 && y > 186) c = '#5a5a54';
    img.set(x, y, c);
  }
  return img;
}

// ---------- George LeBay's place: stone cottage, willow, dirt yard; ground y = 204 ----------
export function paintLeBayYard() {
  const img = new Pix(256, 240);
  sky(img, 0, 100, ['#8ab4cc', '#b8ccc8', '#e8d8a8', '#f0c880']);
  // willow and scrub behind
  for (let y = 40; y < 180; y++) for (let x = 0; x < 256; x++) {
    const n = hash2(x >> 2, y >> 2, 61), edge = 60 + Math.sin(x * 0.05) * 14 + Math.sin(x * 0.17) * 5;
    if (y > edge || y > 120) img.set(x, y, n < 0.3 ? '#2e4a24' : n < 0.7 ? '#3e5a2e' : bayer(x, y) < 0.5 ? '#5a7a3a' : '#4a6a34');
  }
  // the cottage: fieldstone walls, a sagging shingle roof, porch door, window
  for (let y = 96; y < 176; y++) for (let x = 70; x < 196; x++) {
    const sx = (x + ((y >> 3) & 1) * 5) % 10, sy = y % 8;
    let c = sx === 0 || sy === 0 ? '#4a4038' : hash2(x / 10 | 0, y >> 3, 63) < 0.5 ? '#9a8a74' : '#8a7a64';
    if (bayer(x, y) < 0.12) c = '#b4a48a';
    img.set(x, y, c);
  }
  for (let y = 66; y < 98; y++) { const half = (y - 66) * 2.3 + 6; for (let x = Math.round(133 - half); x < 133 + half; x++) if (x >= 62 && x < 204) img.set(x, y + Math.round(Math.abs(x - 133) * 0.02), ((x >> 2) + (y >> 1)) % 3 === 0 ? '#3a3632' : (y & 1) ? '#5a524a' : '#6a6058'); }
  img.hline(62, 203, 97, P.ink);
  img.rect(84, 112, 26, 22, '#3a3028'); img.rect(86, 114, 22, 18, '#e8d8a8'); img.vline(97, 114, 131, '#3a3028'); img.hline(86, 107, 123, '#3a3028');
  img.rect(140, 122, 20, 54, '#3a3028'); img.rect(142, 124, 16, 52, '#7a5a3a'); img.set(155, 150, P.chromeL);
  // junk in the yard: tires, a bucket, a rusted chair
  for (const [tx, ty] of [[24, 196], [36, 198]]) { img.ellipse(tx, ty, 7, 4, '#1a1612'); img.ellipse(tx, ty, 3, 1.5, '#3a3028'); }
  img.rect(214, 186, 8, 10, '#6a6e74'); img.hline(214, 221, 186, '#9aa0a8');
  // dirt yard with weeds and tire ruts
  for (let y = 176; y < 240; y++) for (let x = 0; x < 256; x++) {
    let c = bayer(x, y) < 0.3 ? '#b8946a' : '#a8845a';
    if (Math.abs(y - 212) < 1.2 || Math.abs(y - 222) < 1) c = '#8a6a48';
    if (hash2(x >> 1, y >> 1, 65) < 0.06) c = '#6a7a3a';
    if (y < 180 && hash2(x, y, 66) < 0.4) c = '#5a6a34';
    img.set(x, y, c);
  }
  return img;
}

// ---------- Dennis's car: a plain, boxy 1970s two-door in faded green (generic; no make), side 112x40 ----------
export function paintSedan() {
  const img = new Pix(112, 40);
  const B = ['#2e4a3a', '#4a6a54', '#6a8a70', '#8aa88e'];
  img.poly([[4, 26], [8, 18], [30, 17], [40, 8], [74, 8], [84, 17], [106, 19], [108, 28], [104, 31], [6, 31]], (x, y) => y < 17 ? B[2] : y < 20 ? B[3] : y < 26 ? B[1] : B[0]);
  img.poly([[42, 10], [72, 10], [80, 17], [34, 17]], '#2a3a4e'); img.vline(56, 10, 17, B[0]); img.line(44, 11, 38, 16, '#8ab4cc');
  img.hline(4, 106, 24, '#c8c6bc'); img.rect(2, 26, 6, 3, '#c8c6bc'); img.rect(104, 25, 6, 3, '#c8c6bc');
  img.rect(104, 20, 3, 3, '#f3c66e'); img.rect(4, 21, 2, 3, '#b52832');
  for (const wx of [24, 86]) { img.ellipse(wx, 31, 7, 7, '#141012'); img.ellipse(wx, 31, 3.5, 3.5, '#9aa0a8'); img.set(wx - 1, 30, '#efede4'); }
  img.outline(P.ink);
  return img;
}

// ---------- Chapter 1 pickups, 16x16: 0 gas can, 1 battery, 2 jumper cables, 3 glint ----------
export function paintCh1Props() {
  const img = new Pix(64, 16);
  img.rect(2, 4, 11, 10, '#b52832'); img.rect(3, 5, 9, 8, '#d8402a'); img.rect(9, 2, 3, 3, '#e6d23a'); img.hline(3, 11, 9, '#8e1d18');
  img.rect(18, 6, 12, 8, '#1a1a1e'); img.rect(19, 7, 10, 6, '#2a2a32'); img.rect(19, 4, 3, 2, '#b52832'); img.rect(26, 4, 3, 2, '#3a3e46'); img.hline(19, 28, 9, '#f3c66e');
  for (let i = 0; i < 12; i++) { img.set(34 + i, 10 + Math.round(Math.sin(i * 0.8) * 2), '#1a1a1e'); img.set(34 + i, 11 + Math.round(Math.sin(i * 0.8 + 1) * 2), '#1a1a1e'); }
  img.rect(33, 8, 3, 3, '#b52832'); img.rect(45, 9, 3, 3, '#1a1a1e');
  const o = new Pix(64, 16); o.blit(img, 0, 0); o.outline(P.ink);
  for (const [x, y, c] of [[56, 3, P.white], [56, 13, P.lamp], [51, 8, P.lamp], [61, 8, P.lamp], [56, 8, P.white], [55, 8, P.lamp], [57, 8, P.lamp], [56, 7, P.lamp], [56, 9, P.lamp]]) o.set(x, y, c);
  return o;
}

// ---------- hand-lettered FOR SALE card for her rear side glass (overlay on christine_garage, origin shared) ----------
export function paintForSale() {
  const img = new Pix(128, 64);
  img.rect(47, 27, 19, 13, '#efe6c8'); img.hline(47, 65, 27, '#c8bc98'); img.vline(65, 27, 39, '#c8bc98');
  const G = { F: ['111', '100', '110', '100', '100'], O: ['111', '101', '101', '101', '111'], R: ['110', '101', '110', '101', '101'],
    S: ['111', '100', '111', '001', '111'], A: ['010', '101', '111', '101', '101'], L: ['100', '100', '100', '100', '111'], E: ['111', '100', '110', '100', '111'] };
  const word = (w, x, y) => [...w].forEach((ch, i) => G[ch].forEach((row, r) => [...row].forEach((b, c) => b === '1' && img.set(x + i * 4 + c, y + r, '#b52832'))));
  word('FOR', 51, 28); word('SALE', 49, 34);
  img.outline(P.ink);
  return img;
}
