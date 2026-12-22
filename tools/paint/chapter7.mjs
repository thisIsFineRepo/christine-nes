// Chapter 7, "The Last Ride": Will Darnell's den, the night she comes for him.
//   den   256x240 side view. Knotty-pine paneling, a recliner and a console TV by the front door, two windows onto
//         his dark yard (where her lamps come from), a roll-top desk with the phone under a green banker's lamp at
//         the far right, a framed photo of an old wrecker, a calendar, an ashtray stand. Lights low; the lamp the
//         one warm pool. Headlight shafts through the windows are drawn by the scene, not here.
import { Pix, bayer, hash2 } from '../lib/pix.mjs';
import { text } from './garage.mjs';

export const DEN = { groundY: 200, walkY: 206, walkMin: 34, walkMax: 230, windows: [[66, 92, 44, 50], [146, 92, 44, 50]], phoneX: 222, chairX: 40, doorX: 14 };

export function paintDen() {
  const img = new Pix(256, 240), gy = DEN.groundY;
  // ceiling shadow and paneling: vertical boards, knots, darker toward the top (the lamp is low)
  for (let y = 0; y < gy; y++) for (let x = 0; x < 256; x++) {
    const board = Math.floor(x / 11), seam = x % 11 === 0;
    const base = hash2(board, 0, 71) < 0.5 ? ['#3a2416', '#5a3a22', '#7a5230'] : ['#34200f', '#523420', '#6e4a2a'];
    const lit = Math.max(0, 1 - Math.hypot((x - 226) / 120, (y - 150) / 110));            // the desk lamp's spill
    const k = y < 40 ? 0 : bayer(x, y) < 0.35 + lit * 0.6 ? (bayer(x + 3, y) < lit ? 2 : 1) : 0;
    let c = seam ? '#1e120a' : base[k];
    if (!seam && hash2(x >> 1, y >> 2, board + 72) < 0.012) c = '#24160c';                 // knots
    img.set(x, y, c);
  }
  img.rect(0, 0, 256, 18, '#140c08'); img.hline(0, 255, 18, '#2a1a10');                    // ceiling, crown moulding
  img.rect(0, gy - 12, 256, 12, '#24160c'); img.hline(0, 255, gy - 12, '#4a3020');         // baseboard
  // the windows: night yard beyond, junk silhouettes and a chain fence
  for (const [wx, wy, ww, wh] of DEN.windows) {
    for (let y = wy; y < wy + wh; y++) for (let x = wx; x < wx + ww; x++) {
      let c = bayer(x, y) < (y - wy) / wh * 0.5 ? '#101828' : '#0a0e1a';
      const junk = wy + wh - 10 - Math.round(6 * Math.abs(Math.sin(x * 0.21)) + (hash2(x >> 3, 1, 73) * 6));
      if (y > junk) c = '#05070c';
      if (y === wy + wh - 16 && x % 3 === 0) c = '#1c2434';                                   // fence wire
      img.set(x, y, c);
    }
    img.rect(wx - 3, wy - 3, ww + 6, 3, '#d8cdb0'); img.rect(wx - 3, wy + wh, ww + 6, 4, '#d8cdb0'); // casing, sill
    img.rect(wx - 3, wy, 3, wh, '#c8bca0'); img.rect(wx + ww, wy, 3, wh, '#a89c80');
    img.rect(wx + ww / 2 - 1, wy, 2, wh, '#c8bca0'); img.rect(wx, wy + wh / 2 - 1, ww, 2, '#c8bca0');   // muntins
    for (let y = wy - 4; y < wy + wh + 6; y++) { img.set(wx - 6, y, '#6a2a20'); img.set(wx + ww + 5, y, '#6a2a20'); } // curtain edges
    for (let y = wy - 6; y < wy + wh + 8; y++) for (let x = 0; x < 5; x++) { img.set(wx - 10 + x, y, x < 2 ? '#4a1a14' : '#7a3426'); img.set(wx + ww + 6 + x, y, x > 2 ? '#4a1a14' : '#7a3426'); }
  }
  // front door at the left
  img.rect(4, 86, 26, gy - 86, '#2a1a10'); img.rect(6, 88, 22, gy - 88, '#4a2e1a');
  for (const y of [96, 140]) img.rect(9, y, 16, 34, '#3a2416');
  img.rect(24, 140, 3, 3, '#c8a050'); img.rect(12, 92, 10, 3, '#1a1008');
  // recliner and a console TV, cold
  img.poly([[32, gy], [34, 158], [44, 150], [58, 152], [60, 176], [62, gy]], '#5a4a2a');
  img.rect(36, 168, 26, 14, '#6e5a34'); img.rect(30, 166, 6, 22, '#4a3a20'); img.rect(60, 166, 6, 22, '#4a3a20');
  img.rect(96, 160, 34, 28, '#3a2416'); img.rect(99, 163, 22, 17, '#141820'); img.rect(124, 164, 4, 3, '#c8a050'); img.rect(124, 170, 4, 3, '#c8a050');
  for (let y = 164; y < 179; y++) for (let x = 100; x < 120; x++) if (bayer(x, y) < 0.08) img.set(x, y, '#2a3240');
  img.rect(98, 188, 3, 12, '#24160c'); img.rect(125, 188, 3, 12, '#24160c');
  // ashtray stand between
  img.rect(140, 170, 2, 30, '#8a8d94'); img.ellipse(141, 169, 5, 2, '#8a8d94'); img.rect(137, 198, 9, 2, '#5a5e68');
  // framed photo of a wrecker and a parts calendar above the desk
  img.rect(198, 64, 30, 22, '#1a1008'); img.rect(200, 66, 26, 18, '#a89c80');
  img.rect(204, 76, 14, 5, '#3a3a34'); img.rect(214, 72, 6, 4, '#3a3a34'); img.line(218, 72, 224, 66, '#3a3a34'); img.set(206, 81, '#1a1a18'); img.set(215, 81, '#1a1a18');
  img.rect(234, 60, 18, 24, '#e6e2d6'); img.rect(234, 60, 18, 6, '#a8281e'); text(img, '78', 237, 70, '#3a2416');
  // roll-top desk, banker's lamp, the phone
  img.rect(194, 130, 60, 70, '#3a2210'); img.rect(196, 132, 56, 10, '#5a3a20'); img.rect(196, 142, 56, 2, '#24140a');
  for (const y of [150, 166, 182]) { img.rect(198, y, 24, 13, '#4a2e18'); img.rect(208, y + 5, 4, 2, '#c8a050'); }
  img.rect(194, 112, 60, 18, '#2e1a0c'); for (let x = 196; x < 252; x += 3) img.vline(x, 113, 128, '#3a2414');  // the roll-top, up
  img.rect(198, 124, 14, 4, '#c8c6bc'); img.rect(200, 120, 10, 4, '#e6e2d6');                                   // papers
  img.rect(236, 110, 2, 18, '#c8a050'); img.ellipse(237, 108, 8, 3, '#1e6a3a'); img.hline(230, 244, 110, '#2e8a4a');   // banker's lamp
  // lamp pool on the desk top and the wall behind
  for (let y = 100; y < 132; y++) for (let x = 210; x < 256; x++) { const e = Math.hypot((x - 237) / 24, (y - 124) / 14); if (e < 1 && bayer(x, y) < (1 - e) * 0.5) img.set(x, y, y < 112 ? '#8a6a3a' : '#c8b48a'); }
  // the rotary phone, black, catching the lamp
  img.rect(212, 123, 18, 7, '#141414'); img.hline(213, 228, 123, '#5a5a5a'); img.rect(214, 118, 14, 4, '#1e1e1e'); img.hline(214, 227, 118, '#6a6a6a');
  img.ellipse(221, 126, 3, 2, '#3a3a3a'); img.set(221, 126, '#c8c6bc'); img.line(230, 127, 238, 130, '#141414');
  // carpet: brown shag, darker at the edges
  for (let y = gy; y < 240; y++) for (let x = 0; x < 256; x++) {
    const lit = Math.max(0, 1 - Math.hypot((x - 226) / 90, (y - gy) / 40));
    img.set(x, y, hash2(x, y, 74) < 0.3 ? '#2a1a0e' : bayer(x, y) < 0.3 + lit * 0.5 ? '#5a4024' : '#3e2a16');
  }
  return img;
}
