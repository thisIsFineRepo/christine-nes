// Darnell's Do-It-Yourself Garage (Darnell's Auto Wrecking) — interior bay at night, 256x240.
// Original layout after the film's corrugated warehouse look (References/Locations/03-darnells-garage).
import { Pix, bayer, hash2, rng } from '../lib/pix.mjs';
import { P } from '../lib/palette.mjs';
import { GLYPHS } from './font.mjs';

export const GARAGE = {
  floorY: 150, carGroundY: 188, walkY: 206,
  lamps: [[100, 46], [180, 46]],
  hotspots: {
    car: [62, 150, 132, 44], radio: [190, 120, 16, 10], darnell: [214, 160, 24, 46], door: [0, 120, 40, 90], calendar: [150, 120, 18, 22], rules: [112, 103, 30, 14],
  },
};

export function text(img, str, x, y, c, k = 1, shadow = null) {
  let cx = x;
  for (const ch of str.toUpperCase()) {
    const g = GLYPHS[ch] || GLYPHS[' '];
    for (let gy = 0; gy < 7; gy++) for (let gx = 0; gx < 5; gx++) if (g[gy][gx] === '1')
      for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) {
        if (shadow) img.set(cx + gx * k + i + 1, y + gy * k + j + 1, shadow);
        img.set(cx + gx * k + i, y + gy * k + j, typeof c === 'function' ? c(cx + gx * k + i, y + gy * k + j) : c);
      }
    cx += 6 * k;
  }
}

export function paintGarage() {
  const W = 256, H = 240;
  const img = new Pix(W, H, P.ink);
  const lampLight = (x, y) => {
    let l = 0;
    for (const [lx, ly] of GARAGE.lamps) {
      const d = Math.hypot((x - lx) / 1.0, (y - ly) / 1.25);
      const cone = y > ly ? Math.max(0, 1 - Math.abs(x - lx) / (12 + (y - ly) * 0.75)) : 0;
      l = Math.max(l, Math.max(0, 1 - d / 120) * 0.7 + cone * 0.35);
    }
    return Math.min(1, l);
  };
  const shade3 = (x, y, dark, mid, lit, bias = 0) => { const l = lampLight(x, y) + bias; return bayer(x, y) < l - 0.15 ? (bayer(x, y) < l - 0.55 ? lit : mid) : dark; };

  // ---------- corrugated back wall ----------
  for (let y = 0; y < 150; y++) for (let x = 0; x < W; x++) {
    const rib = x % 6;
    const base = rib === 0 ? [P.ink, P.night, P.slate] : rib === 1 ? [P.night, P.slate, P.steelL] : rib < 4 ? [P.night, P.indigo, P.steel] : [P.ink, P.night, P.slate];
    img.set(x, y, shade3(x, y, base[0], base[1], base[2]));
  }
  // horizontal girts and rust streaks
  for (const gy of [62, 116]) for (let x = 0; x < W; x++) {
    img.set(x, gy, shade3(x, gy, P.night, P.steel, P.steelL, 0.1)); img.set(x, gy + 1, shade3(x, gy, P.ink, P.slate, P.steel)); img.set(x, gy + 2, P.ink);
    if (hash2(x, gy, 1) < 0.05) for (let k = 0; k < 4 + hash2(x, 2, 2) * 18; k++) img.set(x, gy + 3 + k, bayer(x, k) < 0.5 ? P.rustD : P.rust);
  }

  // ---------- clerestory windows: dry California night outside ----------
  for (let wx = 64; wx < 248; wx += 30) {
    for (let y = 22; y < 38; y++) for (let x = wx; x < wx + 22; x++) {
      const frame = y === 22 || y === 37 || x === wx || x === wx + 21 || x === wx + 11 || y === 30;
      let c = frame ? P.slate : y > 33 ? P.indigo : P.night;
      if (!frame && hash2(x, y, 7) < 0.012) c = P.steelL; // a few stars
      if (!frame && y === 35 && hash2(x, 0, 8) < 0.2) c = P.amberD; // far-off sodium lights
      img.set(x, y, c);
    }
  }

  // ---------- roof trusses ----------
  for (let x = 0; x < W; x++) for (let y = 0; y < 20; y++) img.set(x, y, y < 3 ? P.ink : bayer(x, y) < 0.35 ? P.night : P.ink);
  for (let x = 0; x < W; x++) { img.set(x, 16, P.slate); img.set(x, 17, P.night); img.set(x, 3, P.slate); }
  for (let bx = -8; bx < W; bx += 32) { img.line(bx, 16, bx + 16, 3, P.slate); img.line(bx + 16, 3, bx + 32, 16, P.slate); img.line(bx + 1, 16, bx + 17, 3, P.night); }

  // ---------- hand-painted sign ----------
  // weathered sign board, green-on-cream like the yard sign out front
  for (let y = 66; y < 100; y++) for (let x = 52; x < 182; x++) {
    let c = y === 66 || y === 99 || x === 52 || x === 181 ? P.ink : shade3(x, y, P.ivoryS, P.ivory, P.white, -0.1);
    if (hash2(x >> 1, y >> 1, 13) < 0.06) c = P.ivoryD;                           // flaking paint
    img.set(x, y, c);
  }
  text(img, "DARNELL'S", 63, 69, (x, y) => (hash2(x, y, 11) < 0.1 ? P.ivoryD : '#2f6a3e'), 2, '#9b2a2a');
  text(img, 'DO IT YOURSELF GARAGE', 55, 88, (x, y) => (hash2(x, y, 12) < 0.12 ? P.ivoryD : P.ink), 1);
  for (const [bx, by] of [[64, 66], [168, 66]]) { img.vline(bx, 20, by, P.slate); img.vline(bx + 1, 20, by, P.ink); }

  // ---------- roll-up door (left), raised, yard beyond ----------
  for (let y = 40; y < 150; y++) for (let x = 0; x < 50; x++) img.set(x, y, P.ink);
  for (let y = 40; y < 118; y++) for (let x = 2; x < 48; x++) { const s = (y - 40) % 5; img.set(x, y, s === 0 ? P.ink : s === 1 ? P.steel : s < 4 ? P.slate : P.night); }
  for (let x = 2; x < 48; x++) { img.set(x, 118, P.steelL); img.set(x, 119, P.ink); }
  // the yard: stacked wrecks, mud, a sodium lamp
  for (let y = 120; y < 150; y++) for (let x = 2; x < 48; x++) {
    let c = y < 134 ? (bayer(x, y) < 0.3 ? P.indigo : P.night) : y < 138 ? P.slate : bayer(x, y) < 0.5 ? P.concreteD : P.oil;
    const wreck = (x > 6 && x < 22 && y > 126 - (x % 7 === 0 ? 2 : 0) && y < 136) || (x > 26 && x < 44 && y > 129 && y < 137) || (x > 30 && x < 40 && y > 124 && y < 130);
    if (wreck) c = P.ink;
    if (y > 139 && Math.abs(x - 18) < 6 && bayer(x, y) < 0.4) c = P.amberD;   // lamp in a puddle
    img.set(x, y, c);
  }
  img.ellipse(18, 124, 2, 1, P.amberL); for (let y = 125; y < 136; y++) img.set(18, y, P.slate);
  for (let y = 40; y < 150; y++) { img.set(0, y, P.steel); img.set(1, y, P.ink); img.set(48, y, P.steel); img.set(49, y, P.steelL); img.set(50, y, P.ink); }

  // ---------- calendar ----------
  { const [cx, cy] = [150, 120]; img.rect(cx, cy, 18, 22, P.pale); img.rect(cx, cy, 18, 8, '#1f4a3e'); img.rect(cx + 2, cy + 2, 14, 4, P.fury);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) img.set(cx + 2 + i * 3, cy + 10 + j * 3, (i + j * 5) === 13 ? P.red : P.steel);
    text(img, '78', cx + 4, cy + 1, P.white, 1); for (let x = cx; x < cx + 18; x++) img.set(x, cy + 22, P.ink); }

  // ---------- pegboard + tools ----------
  for (let y = 64; y < 114; y++) for (let x = 182; x < 226; x++) img.set(x, y, (x % 4 === 1 && y % 4 === 1) ? P.woodD : shade3(x, y, P.woodD, P.wood, P.woodL));
  for (let x = 182; x < 226; x++) { img.set(x, 64, P.woodL); img.set(x, 113, P.ink); }
  const wrench = (x, y, len) => { for (let i = 0; i < len; i++) { img.set(x, y + i, P.chrome); img.set(x + 1, y + i, P.chromeD); } img.rect(x - 1, y, 4, 2, P.chromeL); img.set(x, y, P.woodD); img.rect(x - 1, y + len, 4, 2, P.chrome); };
  [[186, 70, 18], [191, 70, 22], [196, 70, 15], [201, 70, 25]].forEach(([x, y, l]) => wrench(x, y, l));
  img.rect(208, 70, 12, 3, P.steelL); img.rect(213, 73, 2, 16, P.woodL); img.rect(213, 73, 1, 16, P.wood); // hammer
  for (let i = 0; i < 16; i++) { img.set(186 + i, 100 + (i >> 2), P.steelL); img.set(186 + i, 101 + (i >> 2), P.steel); } // saw
  img.rect(201, 99, 5, 6, P.red); img.ring(214, 103, 3, 5, P.amber); // can + coil
  // house rules board — Darnell's rules, Darnell's garage
  img.rect(110, 103, 36, 14, P.white); img.rect(110, 103, 36, 1, P.ink); img.rect(110, 116, 36, 1, P.ink); img.vline(110, 103, 116, P.ink); img.vline(145, 103, 116, P.ink);
  text(img, 'RULES', 113, 105, '#9b2a2a', 1);
  for (let j = 0; j < 2; j++) for (let x = 113; x < 143; x++) if (hash2(x, j, 4) < 0.7) img.set(x, 113 + j * 2, P.steel);

  // ---------- office door with frosted pane ----------
  for (let y = 74; y < 150; y++) for (let x = 230; x < 254; x++) {
    let c = x === 230 || x === 253 ? P.ink : x === 231 ? P.steelL : shade3(x, y, P.night, P.olive, P.oliveL);
    if (x > 234 && x < 250 && y > 80 && y < 104) c = y === 81 ? P.ink : bayer(x, y) < 0.5 ? P.amberL : P.amber; // lit office beyond
    img.set(x, y, c);
  }
  text(img, 'OFFICE', 233, 108, P.ink, 1);
  img.set(234, 118, P.chromeL); img.set(235, 118, P.chrome);

  // ---------- workbench with radio ----------
  for (let y = 118; y < 152; y++) for (let x = 176; x < 228; x++) {
    let c = y < 121 ? (y === 118 ? P.woodL : P.wood) : y === 121 ? P.ink : shade3(x, y, P.ink, P.woodD, P.wood);
    if (y > 121 && (x === 176 || x === 227 || x === 201)) c = P.ink;
    if (y > 124 && y < 133 && x > 180 && x < 198) c = y === 125 ? P.steel : (y === 129 ? P.ink : P.slate); // drawers
    if ((y === 127 || y === 131) && (x === 189 || x === 190)) c = P.chromeL;
    img.set(x, y, c);
  }
  // shop radio (Christine's songs find every speaker)
  img.rect(188, 108, 20, 10, P.woodD); img.rect(189, 109, 18, 8, P.wood);
  img.rect(190, 110, 10, 5, P.amberD); for (let x = 190; x < 200; x++) img.set(x, 112, x % 2 ? P.amberL : P.amber);
  img.set(196, 110, P.redL); img.set(196, 111, P.redL); img.set(196, 113, P.redL);
  img.ellipse(203, 112.5, 2, 2, P.chrome); img.set(203, 112, P.chromeL); img.rect(188, 117, 20, 1, P.ink);
  // vise
  img.rect(214, 110, 10, 6, P.slate); img.rect(214, 110, 10, 1, P.steelL); img.rect(218, 116, 2, 2, P.steel); img.hline(212, 226, 113, P.steelL);

  // ---------- hanging lamps ----------
  for (const [lx, ly] of GARAGE.lamps) {
    for (let y = 18; y < ly - 6; y++) img.set(lx, y, P.ink);
    img.poly([[lx - 3, ly - 7], [lx + 3, ly - 7], [lx + 9, ly], [lx - 9, ly]], (x, y) => (y === ly - 7 ? P.steelL : x < lx - 3 ? P.slate : x > lx + 4 ? P.steelL : P.steel));
    for (let x = lx - 9; x <= lx + 9; x++) img.set(x, ly, P.ink);
    img.ellipse(lx, ly + 1.5, 3, 2, P.lamp); img.set(lx, ly + 1, P.white);
  }

  // ---------- floor ----------
  for (let y = 150; y < H; y++) for (let x = 0; x < W; x++) {
    const t = (y - 150) / 90;
    let c = shade3(x, y, P.concreteD, P.concrete, P.concreteL, -0.15 + t * 0.1);
    if (bayer(x, y) < 0.08 && c === P.concreteD) c = P.ink;
    if (y === 150) c = P.ink; else if (y === 151) c = P.concreteL;
    img.set(x, y, c);
  }
  // expansion joints converging on a far vanishing point
  for (let i = -5; i <= 6; i++) img.line(128 + i * 22, 152, 128 + i * 70, 240, P.concreteD);
  for (const jy of [168, 192, 224]) for (let x = 0; x < W; x++) if (x % 3) img.set(x, jy, P.concreteD);
  // oil stains under the car + drip trail
  const r = rng(77);
  for (let k = 0; k < 7; k++) { const ox = 80 + r() * 100, oy = 186 + r() * 10, rx = 5 + r() * 14; img.ellipse(ox, oy, rx, rx * 0.22, (x, y) => (bayer(x, y) < 0.55 ? P.oil : undefined) || P.oil); }
  img.ellipse(128, 189, 60, 4, (x, y) => (bayer(x, y) < 0.7 ? P.ink : P.oil));
  // drain grate
  for (let x = 40; x < 60; x++) for (let y = 220; y < 226; y++) img.set(x, y, (x % 2 && y > 220 && y < 225) ? P.ink : P.steel);

  // ---------- drums + tyre stack ----------
  const drum = (x, y, c0, c1, c2) => {
    for (let j = 0; j < 26; j++) for (let i = 0; i < 16; i++) {
      let c = i < 3 ? c1 : i > 11 ? c2 : c0;
      if (j === 0 || j === 25) c = P.ink; if (j === 1) c = c2; if (j === 8 || j === 17) c = c1;
      if (i === 0 || i === 15) c = P.ink;
      img.set(x + i, y + j, c);
    }
    img.ellipse(x + 8, y + 1, 7, 1.5, c2);
    for (let k = 0; k < 5; k++) img.set(x + 4 + k * 2, y + 10 + (k % 2), P.rust);
  };
  drum(8, 158, P.red, P.redD, P.redL); drum(24, 163, P.amber, P.amberD, P.amberL);
  for (let k = 0; k < 4; k++) { const ty = 172 - k * 7; img.ellipse(240, ty, 13, 4, P.tire); img.ellipse(240, ty, 13, 4, (x, y, dx, dy) => (dy < -0.5 ? P.tireL : Math.hypot(dx, dy) < 0.45 ? P.ink : P.tire)); }

  // ---------- vignette ----------
  img.map((x, y, c) => {
    const e = Math.max(Math.abs(x - 128) / 128, Math.abs(y - 130) / 130);
    if (e > 0.82 && bayer(x, y) < (e - 0.82) * 4) return P.ink;
    return undefined;
  });
  return img;
}
