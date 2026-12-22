// Christine on fire: the iconic burning-Fury state in three views that share one fire model (fire.mjs).
//   side   128x96  x8 frames, origin (64, 87): same ground line and pivot as the garage sheet, with headroom
//   front  192x144 x8 frames, origin (96, 141): head-on hero shot for the premonition cinematic
//   drive  64x96   x16 headings x8 frames, origin (32, 64): overlay above the overhead car (same pivot)
// Layering is real depth, not an overlay tint: smoke, back flames, scorched body, front flames (which only
// show their hotter bands over the body so the Fury's silhouette, chrome and lit headlamps read through),
// then embers.
import { Pix, hash2 } from '../lib/pix.mjs';
import { P } from '../lib/palette.mjs';
import { STATES } from './states.mjs';
import { paintSide } from './car-side.mjs';
import { paintFront } from './title.mjs';
import { renderChristine, renderChristineLights } from './car-drive.mjs';
import { riseHeat, paintFire, paintSmoke, paintEmbers, scorch, stamp } from './fire.mjs';

export const BURN_FRAMES = 8;
const field = (w, h) => new Float32Array(w * h);
// flicker that loops with the animation: each source breathes on its own phase
const breathe = (t, k, amt = 0.18) => 1 - amt + amt * Math.sin((t + k * 0.137) * Math.PI * 2 * (1 + (k % 2)));

// ---------- side (garage scale) ----------
export function paintBurningSide(f, n = BURN_FRAMES) {
  const t = f / n, W = 128, H = 96, DY = 32;
  const img = new Pix(W, H);
  const body = scorch(paintSide(STATES.light), { soot: 0.4 });
  const lamps = paintSide(STATES.pristine, { lightsLayer: true });
  const bodyAt = (x, y) => (body.alpha(x, y - DY) > 0);

  // where she burns: engine bay strongest, cabin through the glass, rear deck, wheel arches, a drip trail
  const src = field(W, H), srcF = field(W, H), srcS = field(W, H);
  const S = (a, cx, cy, rx, ry, v, k) => stamp(a, W, H, cx, cy + DY, rx, ry, v * breathe(t, k));
  for (const [cx, k] of [[92, 0], [100, 1], [108, 2], [116, 3]]) { S(src, cx, 35, 7, 3, 1, k); S(srcF, cx, 37, 5, 2, 1, k + 3); }
  for (const [cx, k] of [[52, 4], [61, 5], [70, 6], [78, 7]]) { S(src, cx, 28, 7, 4, 1, k); S(srcF, cx, 31, 4, 2, 0.85, k + 2); }
  S(src, 22, 33, 12, 3, 0.8, 7); S(src, 40, 31, 6, 3, 0.85, 11); S(src, 100, 41, 4, 2, 0.55, 8); S(src, 37, 41, 4, 2, 0.5, 9); S(src, 6, 53, 5, 1.5, 0.45, 10);
  for (let x = 14; x < 120; x += 9) S(srcS, x, 12, 6, 3, 0.9, x);

  const smoke = riseHeat(srcS, W, H, t, { reach: 40, lean: 0.9, sway: 1.2, seed: 4 });
  paintSmoke(img, smoke, W, H, t, { seed: 6 });
  paintFire(img, riseHeat(src, W, H, t, { reach: 56, lean: 0.6, sway: 0.9, seed: 2 }), W, H, t, { seed: 3 });
  img.blit(body, 0, DY);
  paintFire(img, riseHeat(srcF, W, H, t, { reach: 30, lean: 0.6, seed: 7 }), W, H, t, { seed: 8, mask: bodyAt });
  img.blit(lamps, 0, DY); // the headlamps stay lit through the fire
  paintEmbers(img, t, { x0: 18, y0: 60, w: 100, rise: 56, n: 16, seed: 5, drift: -6 });
  return img;
}

// ---------- head-on (cinematic) ----------
export function paintBurningFront(f, n = BURN_FRAMES) {
  const t = f / n, W = 192, H = 144, OX = 24, OY = 64;
  const img = new Pix(W, H);
  const body = scorch(paintFront(), { soot: 0.45 }), lamps = paintFront({ lit: true });
  const bodyAt = (x, y) => body.alpha(x - OX, y - OY) > 0;
  const src = field(W, H), srcF = field(W, H), srcS = field(W, H);
  const S = (a, cx, cy, rx, ry, v, k) => stamp(a, W, H, cx + OX, cy + OY, rx, ry, v * breathe(t, k));
  // hood (engine) burns across its width and roars up in front of the windshield; the cabin burns through
  // the glass and over the roof; the fender tops lick at the quad-lamp brows
  for (const [cx, k] of [[22, 0], [40, 1], [58, 2], [72, 3], [86, 4], [104, 5], [122, 6]]) { S(src, cx, 22, 10, 4, 1, k); S(srcF, cx, 30, 8, 4, 1, k + 5); }
  for (const [cx, k] of [[38, 6], [56, 7], [72, 8], [88, 9], [106, 10]]) { S(src, cx, 4, 11, 5, 1, k); S(srcF, cx, 14, 7, 3, 0.75, k + 1); }
  S(src, 6, 28, 7, 4, 0.85, 9); S(src, 138, 28, 7, 4, 0.85, 10); S(srcF, 10, 32, 5, 3, 0.7, 11); S(srcF, 134, 32, 5, 3, 0.7, 12);
  for (let x = 10; x < 140; x += 12) S(srcS, x, -18, 9, 5, 0.9, x);
  const smoke = riseHeat(srcS, W, H, t, { reach: 48, lean: 0, sway: 1.6, seed: 11 });
  paintSmoke(img, smoke, W, H, t, { seed: 12, scale: 1.8 });
  paintFire(img, riseHeat(src, W, H, t, { reach: 76, lean: 0, sway: 1.3, seed: 13 }), W, H, t, { seed: 14, scale: 1.35 });
  img.blit(body, OX, OY);
  paintFire(img, riseHeat(srcF, W, H, t, { reach: 44, lean: 0, sway: 1.0, seed: 15 }), W, H, t, { seed: 16, scale: 1.2, mask: bodyAt });
  img.blit(lamps, OX, OY);
  paintEmbers(img, t, { x0: 16, y0: 80, w: 160, rise: 78, n: 26, seed: 17, drift: 0 });
  return img;
}

// ---------- overhead (16 headings) ----------
const HEADING = i => (i * Math.PI * 2) / 16; // 0 = north (screen up), clockwise
export function renderScorchedDrive(h) {
  return scorch(renderChristine(STATES.light, h), { soot: 0.5 });
}
export function renderBurningDrive(h, f, n = BURN_FRAMES) {
  const t = f / n, W = 64, H = 96, DY = 32;
  const img = new Pix(W, H);
  const car = renderChristine(STATES.light, h);
  const a = HEADING(h), fx = Math.sin(a), fy = -Math.cos(a); // forward in screen space
  const src = field(W, H), srcS = field(W, H);
  // the footprint burns everywhere, the engine end and the cabin hardest; in 3/4 view heat climbs the screen
  const onCar = (x, y) => car.alpha(x, y - DY) > 0;
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (car.alpha(x, y)) src[(y + DY) * W + x] = Math.max(src[(y + DY) * W + x], hash2(x >> 2, y >> 2, h) < 0.45 ? 0.62 : 0.4);
  stamp(src, W, H, 32 + fx * 13, 32 + DY + fy * 13 * 0.62 - 3, 7, 5, 1.15 * breathe(t, h));
  stamp(src, W, H, 32 - fx * 2, 32 + DY - fy * 2 * 0.62 - 4, 6, 4, 1.1 * breathe(t, h + 3));
  stamp(src, W, H, 32 - fx * 14, 32 + DY - fy * 14 * 0.62 - 2, 5, 3, 0.95 * breathe(t, h + 5));
  stamp(srcS, W, H, 32 - fx * 6, 32 + DY - 22, 13, 5, 0.9);
  const lean = fx * 0.6; // the slipstream drags the flames back off the moving car
  const out = new Pix(W, H);
  paintSmoke(out, riseHeat(srcS, W, H, t, { reach: 22, lean: lean * 1.5, sway: 0.9, seed: 21 + h }), W, H, t, { seed: 22, skip: onCar });
  // over the body only the orange-and-hotter bands draw, so her red and chrome still read through the gaps
  paintFire(out, riseHeat(src, W, H, t, { reach: 42, lean, sway: 0.9, spread: 0.84, seed: 23 + h }), W, H, t, { seed: 24, rough: 0.36, mask: (x, y) => (onCar(x, y) ? 4 : 0) });
  paintEmbers(out, t, { x0: 16, y0: 50, w: 32, rise: 46, n: 10, seed: 25 + h, drift: -fx * 10 });
  img.blit(out, 0, 0);
  return img;
}
export const BURN_DRIVE = { w: 64, h: 96, origin: { x: 32, y: 64 } };
export { renderChristineLights };
