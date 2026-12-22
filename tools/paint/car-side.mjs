// CHRISTINE — 1958 Plymouth Fury two-door hardtop, garage-scale side profile (128x64 cell, nose faces right).
// Proportions measured from the surviving film car (References/Vehicle/01-fury-profile): ~3.9:1 length to
// roof height, 63px wheelbase, low roof, rear fin rising to a point past the bumper, narrow chrome side band
// that splits at the door into the tapered silver fin insert, hooded quad lamps, whitewalls with full caps.
// Origin x=64, wheels planted on y=55. Every condition is the same drawing with panel parameters.
import { Pix, hash2, bayer } from '../lib/pix.mjs';
import { P } from '../lib/palette.mjs';

export const SIDE = { w: 128, h: 64, originX: 64, groundY: 55, rearWheel: [37, 48], frontWheel: [100, 48], tireR: 7 };

const tri = (x, period) => { const t = ((x % period) + period) % period / period; return t < 0.5 ? t * 2 : 2 - t * 2; };
const lerp = (a, b, t) => a + (b - a) * t;

export function paintSide(s, opts = {}) {
  const { lightsLayer = false } = opts;
  const W = 128, H = 64;
  const img = new Pix(W, H);
  const panel = new Uint8Array(W * H); // panel id per pixel (regeneration strain overlay)
  const mat = new Uint8Array(W * H);   // 1 body,2 roof,3 glass,4 chrome,5 insert,6 tire,7 lamp,8 tail
  const PID = { bumper: 1, fender: 2, hood: 3, side: 4, glass: 5, roof: 6, fin: 7, lights: 8, chrome: 9, tire: 10 };
  const put = (x, y, c, m = 1, p = 0) => {
    x = Math.floor(x); y = Math.floor(y);
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    img.set(x, y, c); mat[y * W + x] = m; if (p) panel[y * W + x] = p;
  };
  const RW = SIDE.rearWheel[0], FW = SIDE.frontWheel[0], WY = SIDE.rearWheel[1];
  const crush = Math.round(5 * s.fender);       // front end pushed back
  const F = 121 - crush;                         // front face x
  const roofDip = Math.round(2 * s.roof);
  const hood = s.hood;
  const finDrop = s.fin;

  // ---------- body silhouette ----------
  // top edge: fin tip (x=7,y=30) sweeping down to the deck/belt at the door, level belt, hood falling to the lamp hoods
  const finY = x => {
    let y = x <= 40 ? lerp(30, 35, Math.pow((x - 7) / 33, 1.25)) : 35;
    if (x < 34 && finDrop) y += finDrop * 5 * (34 - x) / 27;
    return y;
  };
  const topY = x => {
    if (x < 56) return Math.round(finY(x));
    let y = x < 88 ? 35 : lerp(35, 36.4, (x - 88) / (F - 88));
    if (x >= F - 6) y = 36;                                  // headlamp hood brow
    if (hood && x >= 89 && x <= F - 2) y -= hood * 2.2 * Math.sin(Math.PI * tri(x - 87, 13));
    return Math.round(y);
  };
  const botY = x => (x < 14 ? 46 : x < 27 ? 48 : x > F - 6 ? 48 : x > 110 ? 49 : 50);
  const archR = (x, y) => Math.hypot((x + 0.5 - RW) / 9.4, (y + 0.5 - WY) / 9) < 1;
  const archF = (x, y) => Math.hypot((x + 0.5 - (FW - Math.round(crush * 0.4))) / 9.4, (y + 0.5 - WY) / 9.2) < 1;
  for (let x = 7; x <= F; x++) {
    const t = topY(x), b = botY(x);
    for (let y = t; y < b; y++) {
      if (archR(x, y) || archF(x, y)) continue;
      if (x === F && (y < 38 || y > 46)) continue;                // round the nose
      if (x <= 8 && y > 40) continue;                              // fin tip overhangs the tail
      const rel = y - t;
      let c = rel === 0 ? P.furyH : y < 39 ? P.furyL : y < 45 ? P.fury : y < 48 ? P.furyD : P.furyK;
      if (y === 37 && x > 60 && x < 112 && (x % 15) < 11) c = P.furyH;      // long showroom reflection
      if (y === 44 && x > 44 && x < 112) c = P.furyD;
      const p = x >= 89 ? (y <= t + 2 && x < F - 3 ? PID.hood : PID.fender) : x < 42 && y < 40 ? PID.fin : PID.side;
      put(x, y, c, 1, p);
    }
  }
  // fin crown: thin bright edge along the fin top
  for (let x = 8; x < 40; x++) { const t = Math.round(finY(x)); if (mat[(t) * W + x] === 1) put(x, t, x % 7 < 5 ? P.furyH : P.furyL, 1, PID.fin); }
  // arch lips
  for (let a = Math.PI; a <= Math.PI * 2; a += 0.02) {
    put(RW + Math.cos(a) * 9.6, WY + Math.sin(a) * 9.2, P.furyK, 1, PID.side);
    put(FW - Math.round(crush * 0.4) + Math.cos(a) * 9.6, WY + Math.sin(a) * 9.4, P.furyK, 1, PID.fender);
  }
  // door: rear edge x=60, front edge x=87; handle; cowl vent
  for (let y = 36; y < 49; y++) { put(60, y, P.furyD, 1, PID.side); put(87, y, P.furyD, 1, PID.side); }
  put(64, 37, P.chromeL, 4, PID.chrome); put(65, 37, P.chrome, 4, PID.chrome); put(66, 37, P.chromeD, 4, PID.chrome);

  // ---------- side band + fin insert ----------
  // front: two chrome lines with a 1px silver band (y 39..41) from the lamp hood back to the door's rear edge;
  // behind the door the upper line climbs toward the fin tip and the band opens into the silver fin insert.
  const bandOff = x => Math.round(s.side * 1.5 * Math.sin(x / 5.1));
  const bandTop = x => (x >= 60 ? 39 : lerp(33, 39, Math.pow((x - 9) / 51, 0.85)));
  const bandBot = x => (x >= 60 ? 41 : lerp(41.6, 41, (x - 9) / 51));
  for (let x = 9; x <= F - 4; x++) {
    const o = bandOff(x);
    const T = Math.round(bandTop(x)) + o, B = Math.round(bandBot(x)) + o;
    for (let y = T; y <= B; y++) {
      if (archR(x, y)) continue;
      if (mat[y * W + x] !== 1 && mat[y * W + x] !== 5) continue;
      const edge = y === T || y === B;
      if (edge && s.chrome && hash2(x, y, 17) < s.chrome * 0.55) continue;     // torn molding
      const c = y === T ? P.chromeL : y === B ? P.chromeD : x >= 60 ? P.insertL : y === T + 1 ? P.insertL : y >= B - 1 ? P.insertD : (x + y) % 5 === 0 ? P.insertL : P.insert;
      put(x, y, c, edge ? 4 : 5, edge ? PID.chrome : PID.side);
    }
  }
  for (let y = 33; y <= 43; y++) if (mat[y * W + 9] === 5) put(9, y, P.chromeD, 4, PID.chrome);   // insert's rear chrome edge
  // rocker molding
  for (let x = 47; x <= 90; x++) if (!(s.chrome && hash2(x, 2, 9) < s.chrome * 0.8)) put(x, 49, x % 2 ? P.chrome : P.chromeL, 4, PID.chrome);

  // ---------- greenhouse: white roof, thin pillars, wraparound windshield ----------
  const roofY = 26;
  const dip = x => (x > 52 && x < 73 ? roofDip : 0);
  // roof + rear sail: (40,35) -> (48,27) -> (52,26) .. (74,26) -> (77,27)
  const roofMask = new Pix(W, H);
  roofMask.poly([[39, 35], [47, 28], [51, 26], [75, 26], [78, 28], [74, 28], [50, 29], [45, 35]], '#ffffff');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!roofMask.alpha(x, y) || y < roofY + dip(x)) continue;
    put(x, y, y === roofY + dip(x) ? P.white : x < 47 ? (y > 31 ? P.ivoryS : P.ivory) : P.ivory, 2, PID.roof);
  }
  if (roofDip) for (let x = 54; x < 72; x++) put(x, roofY + roofDip, x % 3 ? P.ivoryS : P.ivoryD, 2, PID.roof);
  // side glass (pillarless, two panes) and windshield wrap
  for (let y = 29; y <= 34; y++) {
    const xa = 50 - (y - 29) * (4 / 5);          // rear quarter glass trailing edge (rounded)
    const xb = 76 + (y - 29) * (10 / 6);         // raked A-pillar
    for (let x = Math.ceil(xa); x <= Math.floor(xb); x++) {
      if (mat[y * W + x] === 2) continue;
      let c = P.glass;
      if (y === 29) c = P.glassL;
      if ((x + y) % 12 === 0 || (x + y) % 12 === 1) c = P.glassL;
      if (y > 31 && x > 52 && x < 70) c = P.glassK;                             // bench seat
      if (x > 77 && x < 84 && y > 29 && Math.hypot(x - 81, y - 32) > 1.4 && Math.hypot(x - 81, y - 32) < 2.6) c = P.glassK; // wheel
      put(x, y, c, 3, PID.glass);
    }
    put(Math.floor(xb) + 1, y, P.chromeL, 4, PID.chrome);                       // A-pillar chrome
  }
  put(61, 30, P.chrome, 4, PID.chrome); put(61, 31, P.chrome, 4, PID.chrome); put(61, 32, P.chromeD, 4, PID.chrome); // vent/door glass split
  for (let x = 50; x <= 76; x++) put(x, 28, P.chrome, 4, PID.chrome);           // drip rail
  // mirror + front-fender antenna
  put(86, 34, P.chromeL, 4, PID.chrome); put(87, 34, P.chrome, 4, PID.chrome); put(86, 33, P.chrome, 4, PID.chrome);
  if (s.fender < 0.8) { img.line(90, 35, 92, 16, P.chrome); put(92, 15, P.chromeL, 4, 0); }
  else img.line(90, 35, 97, 24, P.chromeD);

  // ---------- bumpers ----------
  // rear bumper wraps under the fin; round bullet tail lamp sits above it, at the fin's base
  for (let y = 41; y <= 47; y++) for (let x = 5; x <= 15; x++) {
    if ((x === 5 && (y === 41 || y === 47)) || (x > 11 && y < 44)) continue;
    put(x, y, y <= 42 ? P.chromeL : y >= 46 ? P.chromeD : P.chrome, 4, PID.chrome);
  }
  // front bumper: heavy wrap with bullet guard (bends, drops and tears with damage)
  const bDrop = Math.round(2 * s.bumper), bBack = Math.round(3 * s.bumper);
  for (let y = 44; y <= 49; y++) for (let x = 111 - crush; x <= 123 - crush; x++) {
    const xx = x - bBack + (s.bumper > 0.5 ? Math.round((y - 44) * s.bumper * 0.5) : 0);
    if (x === 123 - crush && (y === 44 || y === 49)) continue;
    if (s.bumper > 0.75 && hash2(x, y, 3) < 0.18) continue;
    let c = y === 44 ? P.chromeL : y >= 48 ? P.chromeD : y === 45 ? P.chromeL : P.chrome;
    if (s.bumper > 0.3 && hash2(x, y, 5) < s.bumper * 0.35) c = P.chromeD;
    put(xx, y + bDrop, c, 4, PID.bumper);
  }
  if (s.bumper < 0.6) for (let x = 120 - crush - bBack; x <= 124 - crush - bBack; x++) for (let y = 45; y <= 47; y++)
    if (!(x === 124 - crush - bBack && y !== 46)) put(x, y + bDrop, y === 45 ? P.chromeL : y === 47 ? P.chromeD : P.chrome, 4, PID.bumper);
  // grille end visible past the fender
  for (let y = 41; y <= 43; y++) put(F, y, y % 2 ? P.chromeD : P.chrome, 4, PID.chrome);

  // ---------- lamps ----------
  // quad lamps under a chrome-rimmed hood: the outer lamp face shows in profile
  const lampC = s.lights > 0.55 ? P.lampD : P.lampM;
  for (let y = 37; y <= 40; y++) { put(F - 1, y, y === 37 ? P.chromeL : lampC, 7, PID.lights); put(F, y, y === 38 ? P.lamp : lampC, 7, PID.lights); }
  if (s.lights > 0.55) { put(F, 38, P.glassH, 7, PID.lights); put(F - 1, 39, P.ink, 7, PID.lights); }
  for (let x = F - 5; x <= F - 1; x++) put(x, 36, x === F - 1 ? P.chromeL : P.chrome, 4, PID.chrome); // hood brow
  put(F - 3, 43, s.lights > 0.5 ? P.amberD : P.amber, 7, PID.lights);                                    // parking lamp
  // bullet tail lamp at the fin base
  if (s.fin < 0.75) { put(6, 39, P.chromeL, 4, PID.chrome); put(7, 39, P.tail, 8, PID.lights); put(7, 40, P.tailD, 8, PID.lights); put(6, 40, P.chrome, 4, PID.chrome); }
  else put(7, 40, P.tailD, 8, PID.lights);

  // ---------- wheels: whitewall + full chrome cap ----------
  const wheel = (cx, cy, flat) => {
    const r = 7;
    const squash = flat ? 1 - flat * 0.28 : 1;
    const wc = cy + (1 - squash) * r;
    for (let y = Math.floor(wc - r * squash) - 1; y <= 55; y++) for (let x = cx - r - 2; x <= cx + r + 2; x++) {
      const dx = x + 0.5 - cx, dy = (y + 0.5 - wc) / squash;
      const d = Math.hypot(dx, dy);
      const bulge = flat && y >= 53 ? flat * 1.6 : 0;
      if (d > r + bulge + 0.1 || y > 55) continue;
      let c = P.tire;
      if (d < 5.6 && d >= 3.7) c = d > 4.7 ? P.wall : P.pale;   // wide whitewall
      if (d < 3.7) {                                             // dog-dish cap
        c = P.chrome;
        if (dx + dy < -1.5) c = P.chromeL;
        if (dx + dy > 2) c = P.chromeD;
        if (d < 1.1) c = P.chromeL;
        if (d > 3) c = P.chromeD;
      }
      if (d > r - 1.1 && dy < -2.5 && dx < 2) c = P.tireL;
      put(x, y, c, 6, PID.tire);
    }
  };
  wheel(RW, WY, 0);
  wheel(FW - Math.round(crush * 0.4), WY, s.tire);

  // ---------- damage overlays ----------
  const dents = [[66, 42, 5, 3], [79, 39, 4, 3], [30, 38, 4, 2], [104, 40, 4, 3], [52, 44, 3, 2], [114, 39, 3, 3], [20, 41, 3, 2]];
  dents.forEach(([dx, dy, rx, ry], i) => {
    const amt = i >= 3 && i < 6 && dx > 89 ? Math.max(s.side, s.fender) : s.side;
    const k = amt - i * 0.08;
    if (k <= 0.05) return;
    const cx = dx - crush * (dx > 89);
    const sx = Math.max(1.5, rx * Math.min(1, k * 1.4)), sy = Math.max(1, ry * Math.min(1, k * 1.4));
    for (let y = Math.floor(dy - sy - 1); y <= dy + sy + 1; y++) for (let x = Math.floor(cx - sx - 1); x <= cx + sx + 1; x++) {
      const m = mat[y * W + x]; if (m !== 1 && m !== 5) continue;
      const ex = (x + 0.5 - cx) / sx, ey = (y + 0.5 - dy) / sy, e = ex * ex + ey * ey;
      if (e > 1.15) continue;
      const red = m === 1;
      const c = e < 0.35 ? (red ? P.furyK : P.insertD) : ex + ey < -0.4 ? (red ? P.furyH : P.white) : ex + ey > 0.5 ? (red ? P.furyD : P.insertD) : (red ? P.fury : P.insert);
      put(x, y, c, m, 0);
    }
  });
  if (hood > 0.2) for (let x = 89; x < F - 2; x++) {          // hood buckle shadows
    if (tri(x - 87, 13) > 0.75 && tri(x - 87, 13) < 0.95) for (let y = topY(x) + 1; y < topY(x) + 1 + Math.round(hood * 3); y++) if (mat[y * W + x] === 1) put(x, y, P.furyK, 1, 0);
  }
  if (crush > 1) for (let k = 0; k < Math.ceil(crush / 2); k++) {  // crumple folds at the nose
    const x0 = F - 4 - k * 4;
    for (let y = 37; y < 48; y++) { const x = x0 + ((y >> 1) % 2); if (mat[y * W + x] === 1) put(x, y, P.furyK, 1, 0); if (mat[y * W + x + 1] === 1) put(x + 1, y, P.furyH, 1, 0); }
  }
  if (s.scratch) {
    const n = Math.round(s.scratch * 9);
    for (let i = 0; i < n; i++) {
      const x0 = 18 + Math.floor(hash2(i, 0, 21) * 90), y0 = 37 + Math.floor(hash2(i, 1, 21) * 9), len = 4 + Math.floor(hash2(i, 2, 21) * 8);
      for (let k = 0; k < len; k++) { const x = x0 + k, y = y0 + Math.round(k * 0.25 * (hash2(i, 3, 21) - 0.5)); if (mat[y * W + x] === 1) put(x, y, k % 3 ? P.steelL : P.furyH, 1, 0); }
    }
  }
  if (s.glass > 0.05) {
    const centers = [[81, 31], [66, 31], [88, 33], [56, 32]];
    centers.forEach(([cx, cy], i) => {
      if (s.glass < 0.2 + i * 0.2) return;
      for (let a = 0; a < 7; a++) {
        const ang = a * 0.9 + i, len = 2 + s.glass * 5 * hash2(a, i, 4);
        for (let r = 0; r < len; r++) {
          const x = Math.round(cx + Math.cos(ang) * r), y = Math.round(cy + Math.sin(ang) * r);
          if (mat[y * W + x] === 3) put(x, y, r < 2 ? P.white : P.glassH, 3, PID.glass);
        }
      }
      if (s.glass > 0.6) img.ellipse(cx, cy, 1.5 * s.glass, 1.1 * s.glass, P.ink, (x, y) => mat[y * W + x] === 3);
    });
  }

  // ---------- neglect (LeBay's yard): oxidized paint, primer, rust ----------
  if (s.dull || s.primer || s.rust) {
    const remap = { [P.furyH]: P.dullL, [P.furyL]: P.dullL, [P.fury]: P.dull, [P.furyD]: P.dullD, [P.furyK]: P.dullD, [P.ivory]: P.ivoryS, [P.white]: P.ivory, [P.chromeL]: P.chrome, [P.insertL]: P.insert, [P.insert]: P.insertD };
    const toHex = c => '#' + (c >>> 8).toString(16).padStart(6, '0');
    img.map((x, y, c) => {
      if (!(c & 0xff)) return;
      const h = toHex(c);
      const m = mat[y * W + x];
      if (s.primer && m === 1 && ((x > 89 && x < 113) || (s.primer >= 1 && x > 60 && x < 87 && y > 41))) return h === P.furyK ? P.primerD : (y % 5 === 0 ? P.primerD : P.primer);
      if (s.dull && remap[h] && bayer(x, y) < s.dull + 0.05) return remap[h];
      return undefined;
    });
    if (s.rust) for (let y = 30; y < 51; y++) for (let x = 7; x < F; x++) {
      if (mat[y * W + x] !== 1) continue;
      const nearArch = Math.min(Math.hypot((x - RW) / 12, (y - WY) / 11), Math.hypot((x - FW) / 12, (y - WY) / 12));
      const n = hash2(x >> 1, y >> 1, 11) * 0.6 + hash2(x, y, 12) * 0.4;
      const edge = y >= 47 ? 0.35 : 0;
      if (n < s.rust * (0.55 - (nearArch - 1) * 0.6 + edge) - 0.25) put(x, y, n < 0.08 ? P.rustD : n < 0.2 ? P.rust : P.rustL, 1, 0);
    }
  }

  img.outline(() => P.ink);

  // ---------- regeneration: metal under strain ----------
  // The panel being re-formed flexes: hot sheen bands ripple across it and its seams glint,
  // then the original showroom sheen settles. No ice, no tint flash — just paint and steel moving.
  const strain = s.strain || {};
  const panelOf = (x, y) => {
    const p = panel[y * W + x], m = mat[y * W + x];
    if (m === 7 || m === 8) return 'lights';
    if (m === 6) return 'tire';
    if (m === 3) return 'glass';
    if (m === 2) return 'roof';
    if (m === 4 && p !== PID.bumper) return 'chrome';
    return Object.keys(PID).find(k => PID[k] === p);
  };
  if (Object.keys(strain).length) {
    const base = img.clone();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!base.alpha(x, y)) continue;
      const k = panelOf(x, y); const f = k ? strain[k] || 0 : 0;
      if (f <= 0) continue;
      const m = mat[y * W + x];
      const v = (((x * 2 - y * 3 + (s.phase || 0) * 4) % 12) + 12) % 12;   // diagonal sheen lines sweeping the panel
      const spark = hash2(x, y, 41 + (s.phase || 0)) < f * 0.03;
      if (m === 6) { if (spark && Math.hypot(x + 0.5 - RW, y + 0.5 - WY) > 5) put(x, y, P.chromeL, m, 0); }
      else if (((v === 0 || (v === 1 && f > 0.6)) && !(m === 1 && y > 44)) || spark) {
        const hot = v === 0 && f > 0.45;
        const c = m === 3 ? (hot ? P.white : P.glassH) : m === 2 ? P.white : m === 4 || m === 5 ? (hot ? P.white : P.chromeL)
          : m === 7 || m === 8 ? P.lamp : (hot ? P.strainH : P.strain);
        put(x, y, c, m, 0);
      }
      const k2 = panelOf(x, y - 1);                              // stressed seam where moving meets settled metal
      if (f > 0.5 && k2 && k2 !== k && (strain[k2] || 0) < 0.3) put(x, y, P.furyK, m, 0);
    }
  }

  if (lightsLayer) return lightsOnly(mat, s);
  return img;
}

// Independent emissive layer: only lit lamps + small halo, aligned to the same origin.
function lightsOnly(mat, s) {
  const L = new Pix(128, 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 128; x++) {
    const m = mat[y * 128 + x];
    if (m === 7) L.set(x, y, s.lights > 0.55 ? P.lampD : P.lamp);
    if (m === 8) L.set(x, y, '#ff6a4a');
  }
  const halo = L.clone();
  halo.outline(() => '#fff3c260');
  return halo;
}
