// Chapter 8, "Darnell's - Final Showdown": the garage after hours, and the crawler loader.
//   arena    512x240 side view of Darnell's at night, working lights off, three bulbs left burning. Left: the back
//            roll-up door onto the lot and its switch box. Then oil drums, the grease pit, a workbench; the raised
//            office (window, stairs up to a landing); bay 20 at the right, painted on the wall. Corrugated walls,
//            backlight through the high windows, dust in the beams.
//   loader   120x80 Cat-yellow crawler loader, facing right: tracks (two link phases), engine, cab with Dennis at the
//            controls, lift arms and bucket. Frames: 0/1 bucket low, 2/3 bucket high, 4 bucket mid (slam).
import { Pix, bayer, hash2 } from '../lib/pix.mjs';
import { text } from './garage.mjs';

export const ARENA = { w: 512, groundY: 204, walkY: 206, door: [0, 58], switchX: 66, pit: [156, 206], stairs: [262, 300], landingY: 150, office: [300, 392], bayX: 432, lamps: [[120, 40], [250, 40], [452, 40]] };

export function paintArena() {
  const W = ARENA.w, img = new Pix(W, 240), gy = ARENA.groundY;
  const light = (x, y) => { let l = 0; for (const [lx, ly] of ARENA.lamps) { const cone = y > ly ? Math.max(0, 1 - Math.abs(x - lx) / (10 + (y - ly) * 0.6)) : 0; l = Math.max(l, Math.max(0, 1 - Math.hypot(x - lx, (y - ly) * 1.2) / 110) * 0.6 + cone * 0.4); } return Math.min(1, l); };
  // corrugated walls: ribs every 6px, rust streaks, lit by the bulbs
  for (let y = 0; y < gy; y++) for (let x = 0; x < W; x++) {
    const rib = x % 6, l = light(x, y) + (rib === 1 ? 0.12 : rib === 4 ? -0.12 : 0);
    let c = bayer(x, y) < l - 0.1 ? (bayer(x, y) < l - 0.5 ? '#8a94a0' : '#5a6270') : y < 30 ? '#0c0e14' : '#262c36';
    if (hash2(x >> 2, 0, 81) < 0.18 && y > 60 && hash2(x, y >> 3, 82) < 0.5 && bayer(x, y) < 0.4) c = '#5a3424';   // rust streaks
    img.set(x, y, c);
  }
  // roof trusses and high windows with moonlight
  for (let x = 0; x < W; x += 64) { img.line(x, 30, x + 32, 8, '#3a404c'); img.line(x + 32, 8, x + 64, 30, '#3a404c'); }
  img.hline(0, W - 1, 30, '#4a5260'); img.hline(0, W - 1, 8, '#2a303a');
  for (let x = 20; x < W; x += 96) { img.rect(x, 40, 40, 14, '#1a2030'); for (let yy = 41; yy < 53; yy++) for (let xx = x + 1; xx < x + 39; xx++) if (bayer(xx, yy) < 0.3) img.set(xx, yy, '#4a5a78'); img.vline(x + 20, 40, 53, '#0c0e14'); }
  // back roll-up door and its switch
  const [d0, d1] = ARENA.door;
  for (let y = 70; y < gy; y++) for (let x = d0; x < d1; x++) img.set(x, y, y % 5 === 0 ? '#1a1e26' : bayer(x, y) < light(x, y) ? '#6a7280' : '#3a404c');
  // a wicket door set into the roll-up
  img.rect(18, 150, 24, gy - 150, '#14161c'); img.rect(20, 152, 20, gy - 152, '#4a505c'); img.hline(20, 39, 152, '#6a7280'); img.rect(36, 176, 2, 4, '#c8a050');
  img.rect(d0, 64, d1 - d0 + 4, 6, '#2a2e36'); img.rect(d1, 70, 4, gy - 70, '#1a1e26');
  img.rect(ARENA.switchX - 4, 140, 9, 14, '#3a3e48'); img.rect(ARENA.switchX - 2, 142, 5, 4, '#a8281e'); img.rect(ARENA.switchX - 2, 148, 5, 4, '#2e8a4a');
  img.line(ARENA.switchX, 140, ARENA.switchX, 70, '#14161c');
  // oil drums
  for (const [x, c] of [[96, '#a8281e'], [108, '#c87a1e'], [102, '#a8281e']]) { const top = x === 102 ? 170 : 184; img.rect(x - 6, top, 12, x === 102 ? 14 : 20, c); img.hline(x - 6, x + 5, top + 4, '#1a1010'); img.hline(x - 6, x + 5, top + 10, '#1a1010'); img.ellipse(x, top, 6, 2, '#5a1a14'); }
  // workbench and tool board
  img.rect(214, 120, 40, 40, '#3a2a1e'); for (let x = 217; x < 252; x += 5) img.vline(x, 124, 156, '#5a5e68');
  img.rect(212, 168, 46, 4, '#5a3a20'); img.rect(214, 172, 3, gy - 172, '#3a2414'); img.rect(253, 172, 3, gy - 172, '#3a2414');
  // the office: raised, with a window, a landing and stairs down to the floor
  const [o0, o1] = ARENA.office, ly = ARENA.landingY;
  img.rect(o0, 86, o1 - o0, ly - 86, '#3a3226'); img.rect(o0 + 10, 96, 50, 30, '#c8b878');
  for (let y = 97; y < 125; y++) for (let x = o0 + 11; x < o0 + 59; x++) if (bayer(x, y) < 0.35) img.set(x, y, '#e6d8a0');
  img.vline(o0 + 35, 96, 125, '#3a3226'); text(img, 'OFFICE', o0 + 64, 104, '#c8b878');
  img.rect(o0 - 40, ly, o1 - o0 + 40, 4, '#5a5e68'); img.hline(o0 - 40, o1 - 1, ly, '#8a8d94');             // landing
  for (let x = o0 - 40; x < o1; x += 8) img.vline(x, ly - 14, ly, '#5a5e68'); img.hline(o0 - 40, o1 - 1, ly - 14, '#8a8d94'); // rail
  for (let y = ly + 4; y < gy; y++) for (let x = o0; x < o1; x++) img.set(x, y, bayer(x, y) < 0.15 ? '#2a2e36' : '#1a1c22');  // under the office
  const [s0, s1] = ARENA.stairs;                                                                                              // stairs
  for (let i = 0; i < 9; i++) { const x = s0 + i * 4, y = gy - 6 - i * 6; img.rect(x, y, 8, 2, '#8a8d94'); img.rect(x, y + 2, 8, 4, '#3a3e48'); }
  img.line(s0, gy - 6, s1, ly, '#5a5e68'); img.line(s0, gy - 18, s1, ly - 12, '#8a8d94');
  // bay 20 at the right: a painted number and her parking stripe
  text(img, '20', ARENA.bayX - 6, 90, '#e6e2d6', 3);
  img.rect(ARENA.bayX - 70, 70, 4, gy - 70, '#c8a050'); img.rect(W - 8, 70, 4, gy - 70, '#c8a050');
  // hanging bulbs
  for (const [lx, ly2] of ARENA.lamps) { img.vline(lx, 8, ly2 - 3, '#14161c'); img.ellipse(lx, ly2 - 2, 4, 2, '#3a3e48'); img.rect(lx - 1, ly2, 3, 2, '#fff3c2'); }
  // concrete floor: oil stains, expansion joints, lit pools
  for (let y = gy; y < 240; y++) for (let x = 0; x < W; x++) {
    const l = light(x, y - 60) * 0.8;
    let c = bayer(x, y) < l ? (bayer(x, y) < l - 0.4 ? '#7a7c84' : '#5a5c64') : '#34363e';
    if (y === gy) c = '#8a8d94';
    if (x % 64 === 0) c = '#24262c';
    img.set(x, y, c);
  }
  // oil blots
  for (let i = 0; i < 14; i++) { const cx = 20 + hash2(i, 1, 83) * (W - 40), cy = gy + 6 + hash2(i, 2, 83) * 28, rx = 4 + hash2(i, 3, 83) * 10;
    for (let y = Math.floor(cy - rx / 3); y < cy + rx / 3; y++) for (let x = Math.floor(cx - rx); x < cx + rx; x++) if (Math.hypot((x - cx) / rx, (y - cy) / (rx / 3)) < 1 && bayer(x, y) < 0.7) img.set(x, y, '#24262c'); }
  // the grease pit: a dark slot in the floor with a yellow edge
  const [p0, p1] = ARENA.pit;
  for (let y = gy; y < gy + 18; y++) for (let x = p0; x < p1; x++) img.set(x, y, y === gy ? '#f3c66e' : bayer(x, y) < 0.06 ? '#24262c' : '#08080c');
  for (let x = p0; x < p1; x += 8) img.set(x, gy, '#14161c');
  // dust in the bulb cones
  for (let i = 0; i < 110; i++) { const k = Math.floor(hash2(i, 1, 85) * 3), [lx] = ARENA.lamps[k], y = 50 + hash2(i, 2, 85) * 140, x = lx + (hash2(i, 3, 85) - 0.5) * (20 + (y - 40) * 1.0); if (img.get(x | 0, y | 0)) img.set(x | 0, y | 0, '#c8c6bc'); }
  return img;
}

export function paintLoader() {
  const FW = 120, FH = 80, img = new Pix(FW * 5, FH);
  const Y = ['#9a6a10', '#e0a820', '#f6d060'], K = '#141414';
  for (let f = 0; f < 5; f++) {
    const o = f * FW, phase = f % 2, bucket = f < 2 ? 'low' : f < 4 ? 'high' : 'mid';
    // tracks
    for (let y = 56; y < 78; y++) for (let x = 8; x < 98; x++) {
      const e = (x < 19 ? Math.hypot((x - 19) / 11, (y - 67) / 11) : x > 87 ? Math.hypot((x - 87) / 11, (y - 67) / 11) : Math.abs(y - 67) / 11);
      if (e > 1) continue;
      img.set(o + x, y, e > 0.78 ? ((x + phase * 2) % 4 < 2 ? '#3a3a3a' : K) : '#24242a');
    }
    for (const wx of [19, 41, 64, 87]) { img.ellipse(o + wx, 67, 6, 6, '#4a4a52'); img.ellipse(o + wx, 67, 2, 2, '#8a8d94'); }
    // body and engine hood
    img.rect(o + 14, 34, 74, 22, Y[1]); img.hline(o + 14, o + 87, 34, Y[2]); img.rect(o + 14, 50, 74, 6, Y[0]);
    for (let x = o + 18; x < o + 36; x += 3) img.vline(x, 38, 48, Y[0]);                                        // grille vents
    img.rect(o + 10, 40, 4, 14, Y[0]);                                                                         // counterweight
    img.rect(o + 24, 14, 4, 20, '#3a3a3a'); img.rect(o + 23, 12, 6, 3, K);                                     // exhaust stack
    // cab: pillars, glass, Dennis at the controls
    img.rect(o + 44, 6, 36, 28, K); img.rect(o + 46, 8, 32, 24, '#3a4a5a');
    for (let y = 9; y < 31; y++) for (let x = o + 47; x < o + 77; x++) if (bayer(x, y) < 0.12) img.set(x, y, '#6a7a8a');
    img.ellipse(o + 62, 17, 4, 5, '#c89a78'); img.rect(o + 58, 11, 8, 4, '#8a6a3a'); img.rect(o + 57, 22, 10, 10, '#a8281e'); // Dennis: hair, face, varsity red
    img.vline(o + 62, 8, 31, K); img.rect(o + 42, 4, 40, 3, Y[1]);                                             // cab roof
    img.rect(o + 80, 10, 3, 3, '#fff3c2');                                                                      // work lamp
    // lift arms and bucket
    const pivot = [o + 50, 40], tips = { low: [o + 100, 62], high: [o + 98, 14], mid: [o + 102, 36] }, [tx, ty] = tips[bucket];
    for (let t = -2; t <= 2; t++) img.line(pivot[0], pivot[1] + t, tx, ty + t, t === -2 ? Y[2] : t === 2 ? Y[0] : Y[1]);
    img.line(pivot[0], pivot[1] - 3, tx, ty - 3, K); img.line(pivot[0], pivot[1] + 3, tx, ty + 3, K);
    img.line(o + 80, 50, tx - 4, ty + 4, '#5a5a5a');                                                            // ram
    const bx = tx, by = ty;
    img.poly([[bx - 2, by - 10], [bx + 16, by - 8], [bx + 18, by + 10], [bx, by + 12]], Y[1]);
    img.line(bx + 16, by - 8, bx + 18, by + 10, Y[0]); img.line(bx - 2, by - 10, bx + 16, by - 8, Y[2]);
    for (let i = 0; i < 4; i++) img.rect(bx + 18, by + 1 + i * 3, 3, 1, '#c8c6bc');                            // teeth
    img.line(o + 12, 55, o + 90, 55, Y[0]);
  }
  return img;
}
