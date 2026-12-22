// Possession overlay: the meta layer for when Christine takes the controller away from the player.
// Draws a tiny NES pad with two inks: the player's real presses greyed out and crossed, and the buttons
// Christine is actually pressing in her red. Plus a red-edged dither vignette, rolling interference lines,
// and a small caption. Pure drawing; input.raw / input.state come from the Input module.
import { bayer } from '../engine/gfx.js';

const PAD = { // positions inside a 66x28 pad: a chunky NES controller
  up: [10, 4, 6, 6], down: [10, 16, 6, 6], left: [4, 10, 6, 6], right: [16, 10, 6, 6],
  select: [27, 17, 7, 3], start: [36, 17, 7, 3], b: [47, 11, 7, 7], a: [57, 11, 7, 7],
};

export function drawPad(gfx, input, x, y, t, caption = 'CHRISTINE HAS THE WHEEL') {
  const c = gfx.ctx;
  c.fillStyle = '#07080f'; c.fillRect(x - 2, y - 2, 70, 32);
  c.fillStyle = '#b4c0c3'; c.fillRect(x, y, 66, 28);           // pale grey shell
  c.fillStyle = '#171c35'; c.fillRect(x + 2, y + 2, 62, 24);    // black face
  c.fillStyle = '#344357'; c.fillRect(x + 25, y + 5, 20, 2); c.fillRect(x + 25, y + 9, 20, 2); // grip lines
  c.fillStyle = '#0b0e19'; c.fillRect(x + 10, y + 10, 6, 6);    // d-pad hub
  for (const [b, [px, py, w, h]] of Object.entries(PAD)) {
    const her = input.state?.[b], yours = input.rawHeld(b), X = x + px, Y = y + py;
    c.fillStyle = her ? (Math.floor(t * 12) % 2 ? '#e35042' : '#b52832') : b === 'a' || b === 'b' ? '#6d1425' : '#0b0e19';
    c.fillRect(X, Y, w, h);
    if (yours && !her) { // your press, refused: pale, with a dark cross through it
      c.fillStyle = '#b4c0c3'; c.fillRect(X, Y, w, h);
      c.fillStyle = '#07080f';
      for (let i = 0; i < Math.min(w, h); i++) { c.fillRect(X + i, Y + i, 1, 1); c.fillRect(X + Math.min(w, h) - 1 - i, Y + i, 1, 1); }
    }
  }
  if (caption) { c.fillStyle = '#07080fd0'; c.fillRect(x + 69, y + 7, caption.length * 6 + 6, 12); gfx.text(caption, x + 72, y + 10, Math.floor(t * 3) % 4 ? '#e35042' : '#b52832', { shadow: null }); }
}

// red-edged ordered-dither vignette + rolling interference; strength 0..1
const vignettes = new Map(); // cached per quantised strength: built once, blitted every frame
function vignette(level, h) {
  const key = `${level}:${h}`; if (vignettes.has(key)) return vignettes.get(key);
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = h;
  const c = cv.getContext('2d'); c.fillStyle = '#6d1425';
  for (let y = 0; y < h; y++) for (let x = 0; x < 256; x++) {
    const e = Math.max(Math.abs(x - 128) / 128, Math.abs(y - h / 2) / (h / 2));
    const k = ((e - 0.72) / 0.28) * (level / 8);
    if (k > 0 && bayer(x, y) < k * 0.7) c.fillRect(x, y, 1, 1);
  }
  vignettes.set(key, cv); return cv;
}
// red-edged ordered-dither vignette + rolling interference; strength 0..1
export function drawPossessionFX(gfx, t, strength = 1, h = 240) {
  const c = gfx.ctx, level = Math.round(Math.max(0, Math.min(1, strength)) * 8);
  if (level) c.drawImage(vignette(level, h), 0, 0);
  const roll = Math.floor((t * 70) % h);
  c.fillStyle = 'rgba(227,80,66,0.18)'; c.fillRect(0, roll, 256, 2);
  c.fillStyle = 'rgba(7,8,15,0.35)'; c.fillRect(0, (roll + 97) % h, 256, 1);
}
