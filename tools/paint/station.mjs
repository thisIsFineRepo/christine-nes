// Chapter 6, "Night Vengeance": the service station, where the three of them were when she came back.
//   station      512x240 forecourt after closing. Left to right: the service bay (roll-up door drawn by the game, so it
//                can come down and cave in), the office with its lit plate window and glass door, the pump island
//                under its canopy, the pole sign. The lane in front is hers.
//   station_pov_office   256x240: Vandenberg's view from behind the counter, out through the plate glass.
//   station_pov_bay      256x240: Richie's view from inside the bay: the closed door, its little windows, the seams.
// Her head-on approach, the light through the glass and the seams, and the burst are drawn by the game.
import { Pix, bayer, hash2 } from '../lib/pix.mjs';
import { text } from './garage.mjs';

export const STATION = {
  w: 512, groundY: 206, walkY: 202, curbY: 178,
  bay: { x0: 30, x1: 136, top: 116, cx: 83 },         // the roll-up door's opening
  office: { x0: 160, x1: 226, top: 126, bot: 166, cx: 193, door: [234, 256] },
  pumps: [362, 418], canopy: [320, 480], sign: 496,
};

const sky = img => {
  for (let y = 0; y < 150; y++) for (let x = 0; x < img.w; x++) img.set(x, y, bayer(x, y) < y / 300 ? '#1c2440' : y < 60 ? '#0a0d1c' : '#0e1226');
  for (let i = 0; i < 50; i++) img.set(Math.floor(hash2(i, 3, 71) * img.w), Math.floor(hash2(i, 4, 71) * 70), hash2(i, 5, 71) < 0.3 ? '#c8d0e0' : '#6a7590');
  // a far treeline, then the dark
  for (let x = 0; x < img.w; x++) { const h = 128 + Math.round(5 * Math.sin(x * 0.04) + 3 * Math.sin(x * 0.17) + 2 * hash2(x >> 2, 0, 72)); for (let y = h; y < 178; y++) img.set(x, y, y > 150 && bayer(x, y) < 0.08 ? "#141820" : "#07080f"); }
};
const block = (img, x0, x1, top, bot, base, dark) => {
  for (let y = top; y < bot; y++) for (let x = x0; x < x1; x++) {
    let c = ((y - top) % 12 === 11) ? dark : base;                    // painted block courses
    if (((x + ((y - top) / 12 | 0) * 9) % 18) === 0 && (y - top) % 12 !== 11) c = dark;
    if (hash2(x >> 2, y >> 2, 73) < 0.05) c = dark;
    img.set(x, y, c);
  }
};

export function paintStationSet() {
  const S = STATION, img = new Pix(S.w, 240);
  sky(img);
  // ---- the building: service bay + office, painted cinder block, flat roof with a fascia
  block(img, 16, 150, 96, S.curbY, '#4c5260', '#363a46');
  block(img, 150, 270, 106, S.curbY, '#5a5a58', '#3e3e40');
  img.rect(12, 92, 142, 5, '#262a34'); img.rect(146, 102, 128, 5, '#2a2a2c');
  img.rect(40, 100, 88, 11, '#1a1c22'); text(img, 'SERVICE', 63, 102, '#a8b0bc');
  // the bay opening: dark inside, a lift post and a tire stack in the gloom
  const B = S.bay;
  for (let y = B.top; y < S.curbY; y++) for (let x = B.x0; x < B.x1; x++) img.set(x, y, bayer(x, y) < 0.05 ? '#1a1c24' : '#08090d');
  img.rect(B.x0 - 3, B.top - 3, B.x1 - B.x0 + 6, 3, '#6a6e78'); img.rect(B.x0 - 3, B.top, 3, S.curbY - B.top, '#5a5e68'); img.rect(B.x1, B.top, 3, S.curbY - B.top, '#5a5e68');
  img.rect(40, 150, 40, 4, '#1c1e26'); img.rect(42, 154, 3, 24, '#1c1e26'); img.rect(75, 154, 3, 24, '#1c1e26'); img.rect(48, 144, 6, 6, '#22242c');   // a workbench, a vise
  for (let i = 0; i < 4; i++) img.ellipse(116, 172 - i * 7, 9, 3, '#15161a');
  // the office: plate window lit by a desk lamp, the counter and register inside, a glass door
  const O = S.office;
  for (let y = O.top; y < O.bot; y++) for (let x = O.x0; x < O.x1; x++) {
    const d = Math.hypot((x - 206) / 40, (y - 150) / 26);            // lamp glow, bottom right of the room
    let c = d < 0.5 ? '#c8a860' : d < 0.9 ? (bayer(x, y) < 0.5 ? '#9a7c48' : '#6a5434') : bayer(x, y) < (1.4 - d) * 0.6 ? '#5a4630' : '#2a2420';
    img.set(x, y, c);
  }
  img.rect(O.x0, 156, O.x1 - O.x0, 10, '#3a2a20'); img.rect(O.x0, 156, O.x1 - O.x0, 1, '#6a5030');   // counter
  img.rect(170, 146, 14, 10, '#22201c'); img.rect(172, 143, 10, 4, '#2a2622');                       // register
  img.rect(204, 146, 3, 10, '#1a1814'); img.rect(200, 144, 10, 3, '#e8d08a');                          // desk lamp
  for (let y = O.top; y < O.top + 10; y += 2) img.hline(O.x0, O.x1 - 1, y, '#7a6a50');                  // blind, half down
  img.rect(O.x0 - 2, O.top - 2, O.x1 - O.x0 + 4, 2, '#8a8e96'); img.rect(O.x0 - 2, O.bot, O.x1 - O.x0 + 4, 3, '#8a8e96');
  img.rect(O.x0 - 2, O.top, 2, O.bot - O.top, '#8a8e96'); img.rect(O.x1, O.top, 2, O.bot - O.top, '#8a8e96'); img.rect(192, O.top, 2, O.bot - O.top, '#8a8e96');
  for (let i = 0; i < 6; i++) img.set(O.x0 + 6 + i, O.top + 14 + i, '#e8dcc0');                         // glass glint
  const [d0, d1] = O.door;
  for (let y = 132; y < S.curbY; y++) for (let x = d0; x < d1; x++) img.set(x, y, x === d0 || x === d1 - 1 || y === 132 ? '#8a8e96' : bayer(x, y) < 0.3 ? '#3a3226' : '#221e1a');
  img.rect(d0 + 4, 140, d1 - d0 - 8, 6, '#c8b890'); img.hline(d0 + 6, d1 - 7, 142, '#6a2a2a'); img.hline(d0 + 6, d1 - 9, 144, '#6a2a2a');   // a CLOSED card
  img.rect(d1 - 6, 156, 2, 3, '#c8c0a8');
  // a soda machine and an oil rack against the office wall
  img.rect(258, 142, 10, 36, '#8e1d18'); img.rect(260, 146, 6, 10, '#d8d0c0'); img.rect(260, 160, 6, 2, '#1a1a1a');
  // ---- the canopy and the pump island
  const [c0, c1] = S.canopy;
  for (let y = 86; y < 98; y++) for (let x = c0; x < c1; x++) img.set(x, y, y === 86 ? '#d8dcd4' : y < 91 ? '#a8aca4' : y === 97 ? '#07080f' : '#6a6e68');
  for (let x = c0 + 8; x < c1 - 8; x += 26) img.hline(x, x + 14, 98, '#3a4a4a');                          // tubes, switched off
  for (const x of [c0 + 6, c1 - 9]) img.rect(x, 98, 3, S.curbY - 98, '#5a5e68');
  for (let y = 99; y < S.curbY; y++) for (let x = c0; x < c1; x++) if (bayer(x, y) < (1 - (y - 99) / 80) * 0.12 && !(x >= c0 + 6 && x < c0 + 9) && !(x >= c1 - 9 && x < c1 - 6)) img.set(x, y, '#1e2426');
  img.rect(346, 170, 108, 8, '#8a8d94'); img.rect(346, 170, 108, 1, '#b8bcc2');
  for (const x of S.pumps) {
    img.rect(x, 140, 16, 30, '#b52832'); img.rect(x, 140, 16, 3, '#e35042'); img.rect(x + 2, 145, 12, 8, '#141418');
    img.set(x + 4, 148, '#f3c66e'); img.set(x + 8, 148, '#f3c66e'); img.set(x + 11, 148, '#f3c66e');
    img.rect(x + 3, 156, 10, 2, '#e6e0d0'); img.rect(x + 15, 150, 3, 10, '#2a2a2e'); img.rect(x + 17, 158, 2, 8, '#2a2a2e');
  }
  // the pole sign: plain, unbranded
  img.rect(S.sign, 60, 3, S.curbY - 60, '#5a5e68'); img.rect(S.sign - 12, 40, 28, 18, '#07080f'); img.rect(S.sign - 11, 41, 26, 16, '#b8c8b0');
  text(img, 'GAS', S.sign - 7, 45, '#07080f');
  // ---- the forecourt: concrete slabs, oil stains, the curb line, the road edge
  for (let y = S.curbY; y < 240; y++) for (let x = 0; x < S.w; x++) {
    let c = y === S.curbY ? '#8a8d94' : y < S.curbY + 3 ? '#5a5e68' : bayer(x, y) < 0.25 ? '#34363c' : '#2a2c32';
    if (y > S.curbY + 3 && (x % 64 === 0 || (y - S.curbY) % 30 === 0)) c = '#202228';
    if (hash2(x >> 3, y >> 2, 74) < 0.05 && y > 186) c = '#18191e';
    if (y > 226) c = bayer(x, y) < 0.15 ? '#24262c' : '#1a1c22';
    if (y === 226) c = '#5a5e68';
    img.set(x, y, c);
  }
  return img;
}

// Vandenberg's view: behind the counter, out through the plate glass at the dark forecourt.
export function paintOfficePov() {
  const img = new Pix(256, 240);
  // outside, through the glass: the forecourt, the canopy, the pumps, all dark
  for (let y = 0; y < 240; y++) for (let x = 0; x < 256; x++) img.set(x, y, y < 118 ? (bayer(x, y) < 0.2 ? '#141a2a' : '#0c1020') : bayer(x, y) < 0.3 ? '#262830' : '#1c1e24');
  for (let x = 0; x < 256; x++) img.set(x, 118, '#3a3c44');
  for (let y = 70; y < 78; y++) for (let x = 150; x < 256; x++) img.set(x, y, y === 70 ? '#4a4e4a' : '#2a2e2c');
  for (const x of [176, 222]) { img.rect(x, 96, 9, 22, '#3a1416'); img.rect(x + 1, 99, 7, 5, '#101012'); }
  // the room: dark walls around the window, the frame and mullion
  for (let y = 0; y < 240; y++) for (let x = 0; x < 256; x++) {
    const inWin = x >= 22 && x < 234 && y >= 34 && y < 164;
    if (!inWin) img.set(x, y, bayer(x, y) < 0.15 ? '#2a2420' : '#1e1a18');
  }
  for (let x = 20; x < 236; x++) { img.set(x, 32, '#6a6e74'); img.set(x, 33, '#4a4e54'); img.set(x, 164, '#6a6e74'); img.set(x, 165, '#4a4e54'); }
  for (let y = 32; y < 166; y++) { img.set(20, y, '#6a6e74'); img.set(21, y, '#4a4e54'); img.set(234, y, '#6a6e74'); img.set(235, y, '#4a4e54'); img.set(127, y, '#5a5e64'); img.set(128, y, '#3a3e44'); }
  // the blind, half down, a few slats bent
  for (let y = 34; y < 64; y += 3) for (let x = 22; x < 234; x++) { const bent = x > 150 && x < 172 && y > 50; img.set(x, y + (bent ? 1 : 0), '#8a7a5a'); if (!bent) img.set(x, y + 1, '#5a4c38'); }
  img.rect(124, 64, 1, 18, '#8a7a5a'); img.rect(123, 82, 3, 3, '#8a7a5a');
  // a calendar and a parts poster on the wall
  img.rect(2, 60, 16, 22, '#d8d0b8'); img.rect(4, 62, 12, 8, '#8e3a2a'); for (let r = 0; r < 4; r++) img.hline(4, 15, 72 + r * 2, '#8a8478');
  img.rect(238, 50, 16, 30, '#c8b890'); img.rect(240, 54, 12, 10, '#3a4a6a');
  // the counter, the register, the phone, a coffee can of pens
  for (let y = 164; y < 240; y++) for (let x = 0; x < 256; x++) img.set(x, y, y < 168 ? '#6a5030' : y < 172 ? '#4a3622' : bayer(x, y) < 0.2 ? '#3a2a1c' : '#2e2216');
  img.rect(30, 140, 52, 26, '#26221e'); img.rect(32, 142, 48, 8, '#3a3630'); for (let i = 0; i < 4; i++) img.rect(36 + i * 11, 152, 8, 5, '#1a1816');
  img.rect(40, 134, 18, 7, '#3a3630'); img.rect(44, 136, 10, 3, '#6a8a6a');
  img.rect(176, 154, 24, 11, '#1a1a1c'); img.rect(180, 150, 18, 5, '#2a2a2c'); img.ellipse(189, 159, 4, 3, '#3a3a3e');
  img.rect(214, 152, 10, 13, '#7a7a74'); for (const x of [215, 218, 221]) img.rect(x, 146, 1, 7, '#c8c0a8');
  return img;
}

// Richie's view: inside the service bay, facing the door he just pulled down.
export function paintBayPov() {
  const img = new Pix(256, 240);
  for (let y = 0; y < 240; y++) for (let x = 0; x < 256; x++) img.set(x, y, bayer(x, y) < 0.12 ? '#1a1c22' : '#121418');
  // the roll-up door: ribbed slats, a row of small windows, the bottom bar, the track on each side
  for (let y = 26; y < 196; y++) for (let x = 24; x < 232; x++) {
    const r = (y - 26) % 10;
    let c = r === 0 ? '#2a2e36' : r === 1 ? '#6a707c' : r < 5 ? '#4e545e' : r < 9 ? '#444a54' : '#363a44';
    if (hash2(x >> 2, y >> 1, 75) < 0.04) c = '#3a3e48';
    img.set(x, y, c);
  }
  for (let i = 0; i < 6; i++) { const x = 34 + i * 33; img.rect(x, 96, 22, 9, '#07080c'); img.rect(x, 96, 22, 1, '#8a8e96'); }
  img.rect(24, 192, 208, 4, '#5a5e68'); img.rect(122, 186, 12, 4, '#8a8e96');
  for (const x of [18, 232]) { img.rect(x, 20, 6, 180, '#2a2c32'); img.rect(x + 2, 20, 2, 180, '#3a3c44'); }
  img.rect(18, 16, 220, 10, '#2a2c32');
  // floor: oil-dark concrete, a drain; the lift post at left, tires and a bench at right
  for (let y = 196; y < 240; y++) for (let x = 0; x < 256; x++) img.set(x, y, bayer(x, y) < 0.2 ? '#2a2c30' : '#222428');
  img.ellipse(128, 224, 18, 4, '#18191c');
  img.rect(4, 60, 10, 160, '#3a3e48'); img.rect(4, 60, 2, 160, '#5a5e68'); img.rect(0, 200, 40, 6, '#3a3e48');
  for (let i = 0; i < 4; i++) { img.ellipse(236, 228 - i * 12, 18, 6, '#0e0f12'); img.ellipse(236, 228 - i * 12, 8, 2, '#1a1c20'); }
  img.rect(200, 140, 56, 6, '#4a3a2a'); img.rect(204, 146, 4, 50, '#3a2a1c'); img.rect(246, 146, 4, 50, '#3a2a1c');
  img.rect(210, 132, 8, 8, '#8e1d18'); img.rect(224, 134, 14, 6, '#5a5e68');
  return img;
}
