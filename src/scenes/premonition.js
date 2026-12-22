// Christine's premonition: two short shots of her burning, shown while she has the wheel.
//   station: side view, she rolls in past the pumps and stops, fire light pooling on the forecourt
//   road:    head-on, she rushes the camera in discrete NES-style size steps, then holds, shimmering
// Pure drawing from (time, assets); the drive scene owns the timeline and audio.
import { bayer, fadeLayer } from '../engine/gfx.js';

const SIZES = [0.25, 0.375, 0.5, 0.75, 1];

export class Premonition {
  constructor() { this.embers = []; }
  reset() { this.embers = []; }
  // warm dithered light pool: an ellipse whose density follows (1-e)*k
  pool(c, cx, cy, rx, ry, k, colors = ['#8e1d18', '#dc4b22', '#f6952b']) {
    for (let y = Math.max(0, Math.floor(cy - ry)); y < Math.min(240, cy + ry); y++) for (let x = Math.max(0, Math.floor(cx - rx)); x < Math.min(256, cx + rx); x++) {
      const e = Math.hypot((x - cx) / rx, (y - cy) / ry); if (e >= 1) continue;
      const v = (1 - e) * k, b = bayer(x, y);
      if (b < Math.min(0.9, v * 0.95)) { c.fillStyle = v > 0.7 && b < 0.35 ? colors[2] : v > 0.4 ? colors[1] : colors[0]; c.fillRect(x, y, 1, 1); }
    }
  }
  // raster heat shimmer: re-copy scanlines of the framebuffer with a small wobbling offset
  shimmer(c, x0, x1, y0, y1, t, amp = 1) {
    const cv = c.canvas, s = cv.width / 256;
    for (let y = y0; y < y1; y++) {
      const o = Math.round(Math.sin(y * 0.55 + t * 22) * amp * (1 - (y - y0) / (y1 - y0) * 0.5));
      if (o) c.drawImage(cv, x0 * s, y * s, (x1 - x0) * s, s, x0 + o, y, x1 - x0, 1);
    }
  }
  updateEmbers(dt, spawn, head) {
    if (spawn) for (let i = 0; i < spawn; i++) this.embers.push(head
      ? { x: 128 + (Math.random() - 0.5) * 120, y: 150 + Math.random() * 40, vx: (Math.random() - 0.5) * 160, vy: -40 - Math.random() * 60, t: 0, grow: 1 }
      : { x: spawn.x, y: 0, vx: 0, vy: 0, t: 0 });
    this.embers = this.embers.filter(e => { e.t += dt; e.x += e.vx * dt; e.y += e.vy * dt; e.vy += 20 * dt; return e.t < 1.2; });
  }
  drawEmbers(c) {
    for (const e of this.embers) {
      c.fillStyle = e.t < 0.3 ? '#fff7d6' : e.t < 0.7 ? '#ffd24a' : '#8e1d18';
      const s = e.grow && e.t > 0.4 && e.t < 0.8 ? 2 : 1;
      c.fillRect(Math.round(e.x), Math.round(e.y), s, s);
    }
  }
  letterbox(c, h = 26) { c.fillStyle = '#07080f'; c.fillRect(0, 0, 256, h); c.fillRect(0, 240 - h, 256, h); }

  drawStation(gfx, A, t, dt) {
    const c = gfx.ctx, sc = A.get('premonition_station').scene;
    A.draw(c, 'premonition_station', 0, 0, 0);
    const k = Math.min(1, t / 1.5), x = Math.round(-70 + (1 - (1 - k) * (1 - k)) * 202);
    const flick = 0.75 + 0.25 * Math.sin(t * 31) * Math.sin(t * 13);
    // fire light on the canopy underside, the pumps, and the wet forecourt
    this.pool(c, x - 6, sc.groundY + 2, 110, 26, flick);
    this.pool(c, x, 102, 80, 8, flick * 0.7, ['#5e1414', '#8e1d18', '#dc4b22']); // canopy underside
    A.draw(c, 'christine_burning_side', A.animFrame('christine_burning_side', 'burn', t * 1000), x, sc.groundY);
    this.shimmer(c, Math.max(0, x - 70), Math.min(256, x + 70), 60, sc.groundY - 46, t, 1);
    // reflection streak on the wet concrete under her
    for (let i = -40; i < 40; i++) if (bayer(x + i, sc.groundY + 6) < 0.3 * flick) { c.fillStyle = '#dc4b22'; c.fillRect(x + i, sc.groundY + 5 + (i & 1) * 2, 1, 1); }
    this.updateEmbers(dt, 0);
    this.letterbox(c);
  }
  drawRoad(gfx, A, t, dt) {
    const c = gfx.ctx, sc = A.get('premonition_road').scene, img = A.img('christine_burning_front'), a = A.get('christine_burning_front');
    A.draw(c, 'premonition_road', 0, 0, 0);
    const step = Math.min(SIZES.length - 1, Math.floor(t / 0.22)), s = SIZES[step];
    const f = A.animFrame('christine_burning_front', 'burn', t * 1000);
    const fw = a.frame_width, fh = a.frame_height, w = Math.round(fw * s), h = Math.round(fh * s);
    const by = Math.round(sc.vanishY + (sc.groundY - sc.vanishY) * s), x = Math.round(sc.vanishX - w / 2);
    const rumble = step === SIZES.length - 1 ? Math.round(Math.sin(t * 50)) : 0;
    const flick = 0.75 + 0.25 * Math.sin(t * 29) * Math.sin(t * 11);
    this.pool(c, sc.vanishX, by - 4, 30 + 140 * s, 6 + 26 * s, flick);
    c.drawImage(img, f * fw, 0, fw, fh, x + rumble, by - Math.round(a.origin.y * s), w, h);
    if (s >= 0.5) this.shimmer(c, Math.max(0, x - 10), Math.min(256, x + w + 10), Math.max(0, by - h - 20), by - Math.round(h * 0.55), t, s >= 1 ? 2 : 1);
    this.updateEmbers(dt, s >= 0.75 ? 2 : 0, true);
    this.drawEmbers(c);
    this.letterbox(c, 20);
    if (t > 2.25) c.drawImage(fadeLayer(Math.min(16, Math.round((t - 2.25) * 64)), '#fff7d6'), 0, 0);
  }
}
