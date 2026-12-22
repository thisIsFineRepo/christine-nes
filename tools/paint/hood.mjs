// Prologue: the line inspection. Every Fury on the line stands with its hood up; Christine's comes down.
// openHood() takes a finished side-profile car (car-side.mjs, pristine, nose right) and lifts its hood:
// the '58 Fury hood is hinged at the cowl, so the front edge rises. The bay shows the big round air cleaner
// and the radiator top; a prop rod holds the lid when it's fully open. The slam frames drop the rod.
import { P } from '../lib/palette.mjs';

const HX = 89, HY = 35.5, L = 28;   // hinge at the cowl, lid length to just behind the lamp brows

export function openHood(img, deg, { rod = true } = {}) {
  const th = deg * Math.PI / 180, c = Math.cos(th), s = Math.sin(th);
  const top = x => { for (let y = 0; y < img.h; y++) if (img.alpha(x, y)) return y; return img.h; };

  if (deg > 2) {
    // the opening: the hood skin is gone, so the fender crown shows a dark gap with the engine behind it
    for (let x = HX + 1; x <= HX + L - 1; x++) { const t = top(x); img.set(x, t, P.ink); }
    // air cleaner: a wide flat pan with a chrome rim and a wing nut, standing proud of the fenders
    const ay = top(100);
    for (let x = 94; x <= 108; x++) { img.set(x, ay - 1, P.steel); img.set(x, ay - 2, x === 94 || x === 108 ? P.chromeD : P.chrome); }
    for (let x = 96; x <= 106; x++) img.set(x, ay - 3, x % 3 ? P.chromeL : P.chrome);
    img.set(101, ay - 4, P.chromeD); img.set(100, ay - 4, P.chromeD); img.set(102, ay - 4, P.chromeD);
    // radiator top tank and hoses at the front of the bay
    const ry = top(113);
    for (let x = 111; x <= 116; x++) img.set(x, ry - 1, x === 111 ? P.ink : P.slate);
    img.set(109, ry, P.ink); img.set(110, ry - 1, P.ink);
  }

  // the lid: three pixels thick, skin on top, primer-dark underside, a chrome lip at the front
  const hits = [];
  for (let y = 0; y < img.h; y++) for (let x = HX - 2; x < HX + L + 4; x++) {
    const dx = x + 0.5 - HX, dy = y + 0.5 - HY;
    const u = dx * c - dy * s;          // along the lid, from the hinge
    const v = -dx * s - dy * c;         // out of the skin (up when closed)
    const depth = 2.4 + (deg > 2 ? 1 : 0) + Math.max(0, u - (L - 6)) * 0.4;   // the panel's turned-down edge, deeper at the front lip
    if (u < -0.5 || u > L + 0.5 || v > 0.6 || v < -depth) continue;
    let col = v > -0.4 ? P.furyH : v > -1.4 ? (u > 3 && u < L - 3 && (u | 0) % 9 < 6 ? P.furyL : P.fury) : (deg > 2 ? (v > -2.4 ? P.furyD : P.primerD) : P.furyD);
    if (u > L - 1.2) col = v > -1.4 ? P.chromeL : P.chromeD;
    if (u < 1.2 && v < -0.4) col = P.ink;   // hinge
    hits.push([x, y, col]);
  }
  for (const [x, y, col] of hits) img.set(x, y, col);
  if (deg > 2) for (const [x, y] of hits) {            // a dark line under the lid so it reads against the body
    const below = img.alpha(x, y + 1) && !hits.some(h => h[0] === x && h[1] === y + 1);
    if (below && deg > 20) img.set(x, y + 1, P.ink);
  }

  // prop rod from the radiator support up to the lid's underside
  if (rod && deg > 30) {
    const bx = 114, by = top(114) + 1;
    const lu = L - 6, lx = HX + lu * c, ly = HY - lu * s + 1.5 * c;
    img.line(bx, by, Math.round(lx), Math.round(ly), P.chromeD);
  }
  return img;
}
