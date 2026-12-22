// Chapter 4, "Under the Drive-In Lights": two viewpoints of one rainy night.
//   drivein_lot   outside: the big screen on its scaffold, the projector beam through the rain, rows of
//                 parked cars and speaker posts, the snack bar's red sign, wet gravel. (Christine is a sprite.)
//   cabin         inside the '58 Fury from the back seat: headliner, mirror, the windshield onto the screen,
//                 the body-colour dash with push-button drive, ribbon pod, radio and glovebox, the ivory wheel.
//   cabin_seat    the front bench's back, a separate layer so heads sit between dash and seat.
//   cabin_glow    the instrument light that comes on by itself: an additive-looking green layer.
//   cabin_people  Arnie and Leigh seen from behind: 0 Arnie, 1 Leigh, 2 Leigh choking, 3 Leigh pounding the glass.
// The film on the screen, rain, wipers and the lock knobs are drawn at runtime.
import { Pix, bayer, hash2 } from '../lib/pix.mjs';
import { P } from '../lib/palette.mjs';
import { text } from './garage.mjs';

export const LOT = { groundY: 204, walkY: 208, carX: 104, doorX: 214, screen: [16, 16, 132, 66], postX: 34 };
export const CABIN = { screen: [96, 36, 64, 30], knobs: [[16, 127], [239, 127]], glass: [[34, 16], [222, 16], [246, 124], [10, 124]], arnieX: 78, leighX: 180, peopleY: 206 };

// a parked car side-on, facing the screen (front to the left): dark body, roof and fins catching the screen light,
// a couple's heads in the glass, a red taillight. x = front bumper, y = ground, len = length in px.
function parked(img, x, y, len, seed) {
  const hb = Math.round(len * 0.2), rh = Math.round(len * 0.15), r0 = x + Math.round(len * (0.3 + hash2(seed, 1, 87) * 0.06)), r1 = r0 + Math.round(len * 0.36);
  const fin = hash2(seed, 2, 87) < 0.6;
  for (let yy = y - hb - rh; yy < y; yy++) for (let xx = x; xx < x + len; xx++) {
    const body = yy >= y - hb, k = (xx - x) / len;
    let inside = body && !(yy < y - hb + 2 && (k < 0.03 || k > 0.98));                         // rounded ends
    if (fin && !body && k > 0.86 && yy >= y - hb - Math.round((k - 0.86) * len * 0.35)) inside = true;  // a tailfin
    const lean0 = r0 + (y - hb - yy) * 0.9, lean1 = r1 - (y - hb - yy) * 0.6;                  // raked pillars
    const cab = !body && xx >= lean0 && xx <= lean1;
    if (!inside && !cab) continue;
    let c = '#1a1d2a';
    if (cab) c = yy === y - hb - rh ? '#7a8098' : (xx > lean0 + 1 && xx < lean1 - 1 && yy > y - hb - rh + 1) ? (bayer(xx, yy) < 0.4 ? '#34405a' : '#26304a') : '#1a1d2a';
    if (body && yy === y - hb) c = '#6a7090';
    if (body && yy === y - hb + 1 && bayer(xx, yy) < 0.5) c = '#3a4058';                                                   // the screen light along the beltline
    if (body && yy === y - 3 && (k < 0.06 || k > 0.94)) c = '#6a6e78';                          // bumpers
    if (body && k > 0.95 && yy > y - hb + 1 && yy < y - hb + 4) c = '#8e1d18';                  // taillight
    img.set(xx, yy, c);
  }
  // the two of them in there
  for (const hx of [r0 + Math.round((r1 - r0) * 0.3), r0 + Math.round((r1 - r0) * 0.62)]) if (hash2(seed, hx, 88) < 0.8) { img.rect(hx, y - hb - rh + 3, 2, rh - 2, '#07080c'); img.set(hx, y - hb - rh + 2, '#07080c'); }
  // wheels
  for (const wx of [x + Math.round(len * 0.2), x + Math.round(len * 0.78)]) { const r = Math.max(2, Math.round(len * 0.07)); img.ellipse(wx, y - r + 1, r, r, '#07080a'); img.set(wx, y - r + 1, '#3a3e48'); }
}
// the back of a parked car, seen through her windshield: the screen glows through their rear glass
function carBehind(img, cx, y, w, seed, inside) {
  for (let yy = y - Math.round(w * 0.34); yy < y; yy++) for (let xx = cx - w / 2; xx < cx + w / 2; xx++) {
    if (!inside(xx, yy)) continue;
    const k = (xx - (cx - w / 2)) / w, h = y - yy, roof = h > w * 0.17, rw = w * 0.32 - (h - w * 0.17) * 0.8;
    if (roof && Math.abs(xx - cx) > rw) continue;
    let c = '#101218';
    if (roof) c = Math.abs(xx - cx) < rw - 2 && h < w * 0.31 ? (bayer(xx, yy) < 0.5 ? '#4a5068' : '#3a4058') : (h >= w * 0.32 ? '#5a6078' : '#101218');
    if (!roof && h > w * 0.15 && (k < 0.06 || k > 0.94)) c = '#101218';
    if (!roof && h > w * 0.08 && h < w * 0.13 && (k < 0.12 || k > 0.88)) c = '#b52832';           // taillights
    if (!roof && h < 3) c = '#4a4e58';                                                            // bumper
    img.set(Math.round(xx), yy, c);
  }
  for (const hx of [cx - w * 0.1, cx + w * 0.1]) if (hash2(seed, hx | 0, 89) < 0.85) img.rect(Math.round(hx) - 2, y - Math.round(w * 0.29), 4, Math.round(w * 0.1), '#0a0b10');
}

const inPoly = (pts, x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };

export function paintLot() {
  const img = new Pix(256, 240);
  // low storm clouds
  for (let y = 0; y < 124; y++) for (let x = 0; x < 256; x++) {
    const n = hash2(x >> 4, y >> 3, 81) * 0.5 + Math.sin(x * 0.05 + y * 0.11) * 0.25, b = bayer(x, y);
    img.set(x, y, y < 40 ? (b < 0.3 + n * 0.3 ? '#121830' : '#0c1024') : b < 0.25 + n * 0.3 ? '#1c2440' : '#121830');
  }
  // the screen: a pale field on a black steel scaffold (the film is projected at runtime)
  const [sx, sy, sw, sh] = LOT.screen;
  img.rect(sx - 3, sy - 3, sw + 6, sh + 6, '#14161c');
  for (let y = sy; y < sy + sh; y++) for (let x = sx; x < sx + sw; x++) img.set(x, y, bayer(x, y) < 0.15 ? '#a8a69c' : '#c8c6bc');
  for (let x = sx + 4; x < sx + sw; x += 18) { img.vline(x, sy + sh + 3, 122, '#24262e'); img.vline(x + 1, sy + sh + 3, 122, '#14161c'); }
  for (let y = sy + sh + 10; y < 122; y += 12) img.hline(sx, sx + sw, y, '#1c1e26');
  // projector beam from the snack bar booth, rain showing in it
  const bx = 204, by = 112;
  for (let y = 0; y < 124; y++) for (let x = sx + sw; x < bx; x++) {
    const k = (bx - x) / (bx - sx - sw), top = by + (sy - by) * k, bot = by + (sy + sh - by) * k;
    if (y < top || y > bot) continue;
    const v = 0.16 + (1 - k) * 0.22;
    if (bayer(x, y) < v) img.set(x, y, k > 0.6 ? '#3a4058' : '#4a5068');
    if (hash2(x, y, 82) < 0.025) img.set(x, y, '#8592a8');
  }
  // tree line and fence along the back
  for (let x = 0; x < 256; x++) { const h = 112 + Math.round(Math.sin(x * 0.07) * 3 + hash2(x >> 2, 0, 83) * 4); for (let y = h; y < 124; y++) img.set(x, y, '#0a0c12'); }
  // the far lot between the trees and the near gravel: darker, wetter, catching a little screen light
  for (let y = 120; y < 154; y++) for (let x = 0; x < 256; x++) { const n = hash2(x >> 1, y >> 1, 86); img.set(x, y, y < 124 && img.alpha(x, y) ? img.get(x, y) : n < 0.5 ? '#121419' : n < 0.92 ? '#181a21' : (x < 150 && bayer(x, y) < 0.5 ? '#3a4058' : '#22252e')); }
  // the snack bar: cinderblock, flat roof, warm windows, a red neon sign, the projection booth slit
  for (let y = 98; y < 178; y++) for (let x = 172; x < 256; x++) {
    let c = ((y >> 2) + ((x + ((y >> 2) & 1) * 4) >> 3)) & 1 ? '#3e4250' : '#363a46'; if ((y & 3) === 0) c = '#2a2e38';
    if (y < 102) c = '#1c1e26';
    if (y >= 126 && y < 150 && x >= 184 && x < 244 && (x - 184) % 20 < 17) c = bayer(x, y) < 0.2 ? '#fff7d6' : '#f3c66e';
    if (x >= 206 && x < 222 && y >= 152) c = bayer(x, y) < 0.3 ? '#f3c66e' : '#d0913a';
    if (y >= 106 && y < 110 && x >= 196 && x < 212) c = '#fff7d6';                       // booth window
    img.set(x, y, c);
  }
  for (let x = 184; x < 244; x += 20) img.vline(x + 8, 126, 149, '#5a4a3a');
  img.rect(178, 82, 74, 14, '#14161c'); text(img, 'SNACK BAR', 188, 86, '#e35042');
  for (let x = 180; x < 250; x++) if (bayer(x, 80) < 0.5) img.set(x, 80 + (x & 1), '#6d1425');
  // rows of parked cars facing the screen, couples in the glass, a speaker post at each space
  for (const [i, x] of [-8, 44, 96].entries()) { parked(img, x, 146, 42, i); img.vline(x + 46, 130, 146, '#3a3e48'); img.rect(x + 44, 128, 5, 3, '#5a5e68'); }
  // wet gravel lot; puddles mirror the snack-bar light and the screen
  for (let y = 154; y < 240; y++) for (let x = 0; x < 256; x++) {
    const n = hash2(x >> 1, y >> 1, 85), pv = Math.sin(x * 0.045 + Math.sin(y * 0.2) * 2) * Math.sin(y * 0.13 + x * 0.01);
    let c = n < 0.3 ? '#1c1e26' : n < 0.8 ? '#24262e' : '#30323c';
    if (pv > 0.55 && y > 176) c = x > 160 ? (bayer(x, y) < 0.35 ? '#d0913a' : '#3a2e22') : (bayer(x, y) < 0.3 ? '#8a8d94' : '#22283a');
    img.set(x, y, c);
  }
  // the middle row, closer: one car each side of the aisle she's parked in
  parked(img, -18, 164, 52, 7); parked(img, 120, 164, 50, 8);
  // the speaker post beside her space, cable hanging
  const px = LOT.postX; img.rect(px, 168, 3, 40, '#4a4e58'); img.rect(px + 1, 168, 1, 40, '#6a6e78'); img.rect(px - 4, 160, 11, 9, '#5a5e68'); img.rect(px - 3, 161, 9, 7, '#3a3e48');
  for (let i = 0; i < 9; i++) img.set(px - 2 + (i % 3) * 3, 162 + Math.floor(i / 3) * 2, '#1c1e26');
  return img;
}

// ---------------- inside the Fury ----------------
export function paintCabin() {
  const img = new Pix(256, 240, '#0c0b10');
  const G = CABIN.glass;
  for (let y = 0; y < 240; y++) for (let x = 0; x < 256; x++) {
    if (y < 16) { img.set(x, y, bayer(x, y) < 0.25 ? '#8a7e66' : (x % 40 < 2 ? '#a89c80' : '#c8bc9e')); continue; }   // headliner, roof bows
    if (inPoly(G, x + 0.5, y + 0.5)) {
      // through the glass: the lot at night, the screen ahead, car roofs, the snack bar off to the right
      let c = y < 70 ? (bayer(x, y) < 0.3 ? '#121830' : '#0c1024') : '#0a0c14';
      if (y > 104) c = bayer(x, y) < 0.3 ? '#1c1e26' : '#14161c';
      if (x > 200 && y > 82 && y < 100) c = bayer(x, y) < 0.4 ? '#d0913a' : '#3a2e22';
      img.set(x, y, c);
      continue;
    }
    img.set(x, y, '#0c0b10');
  }
  const inGlass = (x, y) => inPoly(G, x + 0.5, y + 0.5) && y >= 16;
  carBehind(img, 58, 106, 70, 1, inGlass); carBehind(img, 196, 106, 66, 2, inGlass);
  // the screen through the windshield (the film is drawn at runtime over it)
  const [sx, sy, sw, sh] = CABIN.screen;
  img.rect(sx - 2, sy - 2, sw + 4, sh + 4, '#14161c'); img.rect(sx, sy, sw, sh, '#b4b2a8');
  for (let x = sx + 6; x < sx + sw; x += 14) img.vline(x, sy + sh + 2, 84, '#14161c');
  // pillars and side windows; the drive-in speaker hooked over the driver's window
  for (let y = 16; y < 128; y++) {
    const k = (y - 16) / 108, lx = Math.round(34 + (10 - 34) * k), rx = Math.round(222 + (246 - 222) * k);
    for (let i = -4; i <= 4; i++) { img.set(lx + i, y, i === 4 ? '#8a8d94' : i > 1 ? '#3a1a1e' : '#2a1416'); img.set(rx + i, y, i === -4 ? '#8a8d94' : i < -1 ? '#3a1a1e' : '#2a1416'); }
    for (let x = 0; x < lx - 4; x++) img.set(x, y, bayer(x, y) < 0.2 ? '#1c2440' : '#101528');
    for (let x = rx + 5; x < 256; x++) img.set(x, y, bayer(x, y) < 0.2 ? '#1c2440' : '#101528');
  }
  img.rect(0, 66, 22, 24, '#5a5e68'); img.rect(1, 67, 20, 22, '#3a3e48'); img.rect(20, 62, 4, 8, '#8a8d94');
  for (let i = 0; i < 20; i++) img.set(3 + (i % 5) * 4, 70 + Math.floor(i / 5) * 4, '#1c1e26');
  img.line(10, 89, 18, 128, '#14161c');                                                   // the speaker cable
  // rear-view mirror
  img.rect(127, 14, 2, 6, '#3a3e48'); img.rect(112, 19, 32, 9, '#8a8d94'); img.rect(113, 20, 30, 7, '#1c2440'); for (let x = 114; x < 142; x += 3) img.set(x, 22, '#3a4058');
  // the dash: padded body-colour top, a chrome strip, then the panel
  for (let y = 124; y < 176; y++) for (let x = 0; x < 256; x++) {
    const bow = Math.round(Math.abs(x - 128) * 0.03);
    if (y < 124 + bow) continue;
    let c;
    if (y < 133 + bow) c = y < 126 + bow ? '#e35042' : bayer(x, y) < 0.4 ? '#b52832' : '#8a2028';   // padded top, lit from the screen
    else if (y < 135 + bow) c = y === 133 + bow ? '#efede4' : '#8a8d94';                             // chrome strip
    else if (y < 164) c = bayer(x, y) < 0.15 ? '#8a2028' : '#6d1425';
    else c = bayer(x, y) < 0.3 ? '#2a1014' : '#160a0c';                                                // footwell dark
    img.set(x, y, c);
  }
  // instrument pod (in front of the driver)
  for (let y = 138; y < 162; y++) for (let x = 44; x < 112; x++) {
    const e = Math.hypot((x - 78) / 34, (y - 152) / 14); if (e > 1) continue;
    img.set(x, y, e > 0.9 ? '#c8c6bc' : e > 0.82 ? '#3a3e48' : '#14161c');
  }
  for (let a = 0; a <= 12; a++) { const t = Math.PI * (1 - a / 12), x = Math.round(78 + Math.cos(t) * 26), y = Math.round(156 - Math.sin(t) * 9); img.set(x, y, '#8a8d94'); }
  img.line(78, 156, 62, 151, '#e35042');                                                                // needle at rest
  // push-button drive: the '58's push-button automatic, left of the pod
  img.rect(30, 137, 12, 27, '#3a3e48');
  for (let i = 0; i < 5; i++) { img.rect(32, 139 + i * 5, 8, 4, '#c8c6bc'); img.rect(33, 140 + i * 5, 6, 2, '#efede4'); }
  // radio, centre; glovebox, right
  img.rect(112, 140, 36, 18, '#8a8d94'); img.rect(113, 141, 34, 16, '#c8c6bc'); img.rect(118, 144, 24, 8, '#14161c');
  for (let x = 120; x < 141; x += 3) img.set(x, 148, '#3a3e48');
  img.ellipse(115, 154, 2, 2, '#3a3e48'); img.ellipse(145, 154, 2, 2, '#3a3e48');
  img.rect(164, 140, 56, 20, '#8a2028'); img.hline(164, 219, 140, '#c8c6bc'); img.hline(164, 219, 159, '#3a1014'); img.rect(186, 147, 12, 3, '#c8c6bc');
  // the ivory steering wheel: thin rim, horn ring, two spokes
  for (let y = 120; y < 240; y++) for (let x = 20; x < 136; x++) {
    const d = Math.hypot(x - 76, (y - 182) * 1.15);
    if (d > 42 && d < 46) img.set(x, y, d < 43 ? '#fff7e6' : d > 45 ? '#8a8270' : '#e6dcc4');
    if (d > 28 && d < 30) img.set(x, y, '#c8c6bc');
  }
  img.line(48, 182, 70, 180, '#e6dcc4'); img.line(104, 182, 82, 180, '#e6dcc4'); img.ellipse(76, 182, 6, 5, '#c8c6bc'); img.ellipse(76, 182, 3, 2, '#e35042');
  return img;
}

export function paintSeat() {
  const img = new Pix(256, 240);
  for (let y = 196; y < 240; y++) for (let x = 0; x < 256; x++) {
    const top = 198 + Math.round(Math.abs(x - 128) * 0.02) - (Math.abs(x - 74) < 30 || Math.abs(x - 184) < 30 ? 2 : 0);
    if (y < top) continue;
    const bolster = (x % 108) < 14 || x < 6 || x > 250, pleat = !bolster && x % 7 === 0;
    let c = y < top + 2 ? (bolster ? '#ffffff' : '#e35042') : bolster ? (bayer(x, y) < 0.3 ? '#c8c6bc' : '#e6e2d6') : pleat ? '#6d1425' : bayer(x, y) < 0.25 ? '#8a2028' : '#b52832';
    if (y === top + 9) c = '#c8c6bc';                                                             // white piping
    img.set(x, y, c);
  }
  return img;
}

// the instrument glow: pale green on the faces and a dithered spill over the dash and the heads' edges
export function paintGlow() {
  const img = new Pix(256, 240);
  const G = '#7ae0a0', GL = '#c8f8d8';
  for (let y = 120; y < 176; y++) for (let x = 0; x < 256; x++) {
    let v = 0;
    v = Math.max(v, 1 - Math.hypot((x - 78) / 40, (y - 150) / 18));     // pod
    v = Math.max(v, 1 - Math.hypot((x - 130) / 26, (y - 148) / 12));    // radio
    v = Math.max(v, 0.6 - Math.hypot((x - 36) / 10, (y - 150) / 16));   // buttons
    if (v <= 0) continue;
    if (bayer(x, y) < v * 0.6) img.set(x, y, v > 0.75 ? GL : G);
  }
  // the lit faces
  for (let y = 141; y < 160; y++) for (let x = 50; x < 106; x++) if (Math.hypot((x - 78) / 28, (y - 152) / 11) < 0.82 && bayer(x, y) < 0.35) img.set(x, y, '#2a6a4a');
  img.rect(118, 144, 24, 8, '#2a6a4a'); for (let x = 120; x < 141; x += 3) img.set(x, 148, GL); img.rect(129, 144, 1, 8, '#e35042');
  for (let i = 0; i < 5; i++) img.rect(33, 140 + i * 5, 6, 2, GL);
  for (let a = 0; a <= 12; a++) { const t = Math.PI * (1 - a / 12); img.set(Math.round(78 + Math.cos(t) * 26), Math.round(156 - Math.sin(t) * 9), GL); }
  return img;
}

// Arnie and Leigh from the back seat, 112x100 each, origin bottom-centre (they sit close to the camera)
export const PEOPLE = { w: 112, h: 100 };
export function paintPeople() {
  const W = PEOPLE.w, H = PEOPLE.h, out = new Pix(W * 4, H);
  const AH = ['#0d0a0a', '#241a16', '#4a3a32'], LH = ['#3e1e14', '#6e3a22', '#a0603a'];
  const SW = ['#e8bfb4', '#b48c84', '#f6d8ce'], LJ = ['#1e1e26', '#0a0a0e', '#3a3d4e'];
  const put = (f, x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < H) out.set(f * W + x, y, c); };
  // hair as a mass of soft waves: lit from the screen ahead (top), shadowed at the nape
  const hair = (f, cx, cy, rx, ry, cols, seed, keep = () => true) => {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const e = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry); if (e > 1 || !keep(x, y)) continue;
      // strands fall from the crown: a wave that runs down the head, not across it
      const dx = x + 0.5 - cx, top = (cy - y) / ry, curl = Math.sin(y * 0.2 + seed) * 0.6 + hash2((x + 40) >> 1, y >> 3, seed) * 0.5;
      const w = Math.sin(dx * 1.1 + curl);
      let c = w > 0.55 ? cols[2] : w < -0.5 ? cols[0] : cols[1];
      if (top < 0.1 && w > 0.55 && bayer(x, y) < 0.5) c = cols[1];                          // the light only reaches the upper half
      if (top < -0.5 && bayer(x, y) < 0.6) c = cols[0];                                     // nape in shadow
      if (e > 0.82 && top > 0.15 && bayer(x, y) < 0.7) c = '#b4b8c4';                       // screen light on the crown's edge
      put(f, x, y, e > 0.96 ? P.ink : c);
    }
  };
  const shoulders = (f, x0, x1, y0, cols, lean = 0) => {
    for (let y = y0; y < H; y++) for (let x = x0; x <= x1; x++) {
      const r = Math.min(x - x0, x1 - x), round = Math.max(0, 12 - (y - y0) * 1.4); if (r < round) continue;
      const mid = (x0 + x1) / 2, c = r < 1.5 ? P.ink : x < mid - 16 ? cols[1] : x > mid + 18 ? cols[2] : (bayer(x, y) < 0.15 ? cols[1] : cols[0]);
      put(f, x + Math.round(lean * (H - y) / 30), y, c);
    }
  };
  const neck = (f, cx, y0, y1) => { for (let y = y0; y < y1; y++) for (let x = cx - 9; x < cx + 9; x++) put(f, x, y, x < cx - 4 ? '#8a6448' : x < cx + 3 ? '#a07a5a' : '#c49a7a'); };
  // 0: Arnie: black leather, collar turned up, dark hair swept back and slicked
  shoulders(0, 4, 107, 64, LJ); neck(0, 56, 52, 66);
  for (let y = 56; y < 74; y++) for (const [x, c] of [[38, '#3a3d4e'], [39, '#1e1e26'], [40, '#1e1e26'], [72, '#1e1e26'], [73, '#1e1e26'], [74, '#3a3d4e']]) put(0, x + (x < 56 ? -(y - 56) >> 2 : (y - 56) >> 2), y, c);
  hair(0, 56, 34, 19, 23, AH, 91);
  for (let i = 0; i < 9; i++) { const x = 44 + i * 3; for (let y = 14; y < 40; y++) if (bayer(x, y) < 0.4 && out.get(x, y) !== P.ink) put(0, x, y, '#4a3a32'); }  // comb lines
  for (const sx of [37, 75]) for (let y = 34; y < 44; y++) put(0, sx, y, '#c49a7a');                                                             // ear rims
  // 1: Leigh: long auburn waves over a pink sweater
  shoulders(1, 12, 100, 70, SW); neck(1, 56, 58, 72);
  hair(1, 56, 38, 20, 25, LH, 92); hair(1, 56, 64, 24, 18, LH, 93, (x, y) => y > 56);
  // 2: Leigh choking: head pitched forward, hands at her throat
  shoulders(2, 12, 100, 72, SW);
  hair(2, 56, 52, 20, 19, LH, 94); hair(2, 56, 72, 24, 14, LH, 95, (x, y) => y > 64);
  // from behind, hands at her throat read as elbows lifted out to both sides
  for (const side of [-1, 1]) for (let i = 0; i < 14; i++) for (let k = -3; k <= 3; k++) {
    const x = 56 + side * (30 + i), y = 88 - Math.round(i * 0.9) + k;
    put(2, x, y, Math.abs(k) === 3 ? P.ink : k < 0 ? SW[2] : SW[1]);
  }
  // 3: Leigh pounding the glass: leaning right, fist up at her window
  shoulders(3, 16, 100, 74, SW, 5);
  hair(3, 64, 46, 20, 23, LH, 96); hair(3, 64, 70, 22, 14, LH, 97, (x, y) => y > 62);
  for (let i = 0; i < 34; i++) { const x = 88 + Math.round(i * 0.42), y = 86 - i; for (let k = -2; k <= 2; k++) put(3, x + k, y, Math.abs(k) === 2 ? P.ink : k < 0 ? SW[1] : SW[0]); }
  for (let y = 44; y < 53; y++) for (let x = 98; x < 108; x++) put(3, x, y, y === 44 || x === 98 || x === 107 ? P.ink : (x + y) % 3 ? P.skin : P.skinS);
  return out;
}
