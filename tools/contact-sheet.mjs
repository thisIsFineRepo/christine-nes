// Review sheets at integer scale from the built runtime PNGs (native art, nearest-neighbour only).
import { Pix } from './lib/pix.mjs';
const A = p => new URL(`../assets/${p}`, import.meta.url).pathname;
const O = p => new URL(`../captures/${p}`, import.meta.url).pathname;
const bg = '#1b2142';
const pad = (img, c = bg) => { const p = new Pix(img.w, img.h, c); p.blit(img, 0, 0); return p; };
// Regeneration: 8 aligned garage frames, 3x
const rb = Pix.fromPNG(A('vehicles/christine-rebuild.png'));
const rs = new Pix(128 * 4, 64 * 2, bg); for (let i = 0; i < 8; i++) rs.blit(rb.sub(i * 128, 0, 128, 64), (i % 4) * 128, Math.floor(i / 4) * 64);
rs.scaled(3).save(O('sheet-regeneration-3x.png'));
// Garage states
const gs = Pix.fromPNG(A('vehicles/christine-garage.png'));
const gg = new Pix(128 * 3, 64 * 2, '#5c5b57'); for (let i = 0; i < 6; i++) gg.blit(gs.sub(i * 128, 0, 128, 64), (i % 3) * 128, Math.floor(i / 3) * 64);
gg.scaled(3).save(O('sheet-garage-states-3x.png'));
// Drive: 8 cardinal headings x (pristine, damaged, mangled, rebuild_3), 4x
const dv = Pix.fromPNG(A('vehicles/christine-drive.png'));
const ds = new Pix(64 * 8, 64 * 4, '#262a33');
[0, 2, 3, 6].forEach((row, r) => [0, 2, 4, 6, 8, 10, 12, 14].forEach((h, c) => ds.blit(dv.sub(h * 64, row * 64, 64, 64), c * 64, r * 64)));
ds.scaled(3).save(O('sheet-drive-8dir-3x.png'));
// Cast + portraits, 4x
const cs = new Pix(72 * 5, 64 + 44, bg);
['arnie-early', 'arnie-transformed', 'darnell', 'dennis', 'leigh'].forEach((n, i) => {
  cs.blit(Pix.fromPNG(A(`portraits/${n}.png`)), i * 72, 0);
  if (i > 2) return; // Dennis and Leigh are portrait-only in Phase 1
  const sh = Pix.fromPNG(A(`characters/${n}.png`)); cs.blit(sh.sub(0, 0, 24, 40), i * 72 + 4, 66); cs.blit(sh.sub(24 * 2, 40, 24, 40), i * 72 + 34, 66);
});
cs.scaled(4).save(O('sheet-cast-4x.png'));
console.log('contact sheets written to captures/');
