// Prologue: Detroit, 1957. A timeline cinematic (no extended tutorial, per the brief):
//   card -> the line by day: buckskin-beige Furies roll past, then one red one; the line halts; her radio
//   switches itself on, her lamps light, an inspector reaches under her hood -> hard cut (implied, never shown)
//   -> the empty plant at night: a worker climbs in, the dome light, the radio -> cut -> CHRISTINE title.
// Then the first meta beat: if the player doesn't press START, she presses it for them.
// Hold ENTER to skip to the title.
import { fadeLayer, bayer } from '../engine/gfx.js';
import { drawPad, drawPossessionFX } from '../ui/possession.js';

const T = { card: 0, day: 3.2, halt: 12, radio: 13.4, lamps: 14.6, reach: 15.6, cut1: 16.4, night: 18.4, door: 21.4, radio2: 22, flare: 24, cut2: 25.4, title: 26.6, prompt: 28.6, her: 32, go: 33.4 };
const LINE_Y = 190, FLOOR_Y = 206;

export class PrologueScene {
  constructor(game) { this.g = game; }
  enter() {
    this.t = 0; this.skip = 0; this.fired = new Set(); this.leaving = 0;
    this.w1 = { x: 40, face: 1 }; this.w2 = { x: 236, face: -1 }; this.w3 = { x: -20, face: 1, hidden: false };
    this.g.audio.stopMusic();
  }
  exit() { this.g.input.unlock(); }
  once(k, fn) { if (!this.fired.has(k)) { this.fired.add(k); fn(); } }
  base() { return -70 + Math.min(Math.max(0, this.t - T.day), T.halt - T.day) * ((128 + 70) / (T.halt - T.day)); }
  update(dt, input) {
    const g = this.g, A = g.audio; this.t += dt;
    if (this.leaving) { this.leaving += dt; if (this.leaving > 0.8) g.startCh1(false); return; }
    if ((input.rawHeld('a') || input.rawHeld('start')) && this.t < T.title) { this.skip += dt; if (this.skip > 0.8) { this.t = T.title + 1.2; A.stopMusic(); this.fired.add('title'); } } else this.skip = 0;
    const t = this.t;
    // factory ambience: presses and air tools far off
    if (t > T.day && t < T.cut1 && Math.random() < dt * 1.6) A.sfx(Math.random() < 0.5 ? 'creak' : 'scrape');
    if (t > T.day) this.once('day', () => A.sfx('lamps'));
    if (t > T.halt) this.once('halt', () => A.sfx('impact', 0.35));
    if (t > T.halt + 0.6) this.w2.x = Math.max(200, 236 - (t - T.halt - 0.6) * 30);
    if (t > T.radio) this.once('radio', () => { A.static(0.5); A.play('radio'); this.w1.face = 1; });
    if (t > T.lamps) this.once('lamps', () => A.sfx('lamps'));
    if (t > T.cut1) this.once('cut1', () => { A.stopMusic(); A.sfx('impact', 1); A.sfx('denied'); });
    if (t > T.night && t < T.door) this.w3.x = Math.min(96, -20 + (t - T.night - 0.4) * 42);
    if (t > T.door) this.once('door', () => { A.sfx('lamps'); this.w3.hidden = true; });
    if (t > T.radio2) this.once('radio2', () => { A.static(0.3); A.play('radio'); });
    if (t > T.flare) this.once('flare', () => A.sfx('mend_start'));
    if (t > T.cut2) this.once('cut2', () => { A.stopMusic(); A.sfx('crackle'); A.sfx('impact', 0.5); });
    if (t > T.title) this.once('title', () => A.sfx('lamps'));
    if (t > T.prompt && (input.pressed('start') || input.pressed('a')) && !g.input.locked) { this.leaving = 0.001; A.sfx('confirm'); }
    // nobody pressed START, so she does
    if (t > T.her) this.once('her', () => { A.sfx('seize'); g.input.lock(() => ({ start: this.t > T.go - 0.3 && this.t < T.go - 0.2 })); });
    if (t > T.go && !this.leaving) { this.leaving = 0.001; A.sfx('confirm'); }
  }
  draw(gfx) {
    const g = this.g, c = gfx.ctx, A = g.assets, t = this.t;
    c.fillStyle = '#07080f'; c.fillRect(0, 0, 256, 240);
    if (t < T.day) {
      const n = Math.floor(t * 24);
      gfx.text('DETROIT, MICHIGAN'.slice(0, n), 128, 104, '#eee7d4', { align: 'center' });
      gfx.text('SEPTEMBER 1957'.slice(0, Math.max(0, n - 18)), 128, 120, '#b4c0c3', { align: 'center' });
    } else if (t < T.cut1) {
      A.draw(c, 'factory_day', 0, 0, 0);
      const b = Math.round(this.base());
      for (let i = -2; i <= 2; i++) {
        const x = b + i * 150; if (x < -70 || x > 330) continue;
        if (i === 0) {
          A.draw(c, 'christine_garage', 2, x, LINE_Y);
          if (t > T.lamps && (t > T.lamps + 0.5 || Math.floor(t * 14) % 2)) A.draw(c, 'christine_garage_lights', 0, x, LINE_Y);
        } else A.draw(c, 'fury_beige', 0, x, LINE_Y);
      }
      A.draw(c, 'worker_1957', A.animFrame('worker_1957', t > T.radio ? 'idle' : 'pose', t * 1000), this.w1.x, FLOOR_Y, { flip: this.w1.face < 0 });
      const w2walk = t > T.halt + 0.6 && this.w2.x > 200;
      const w2anim = t > T.reach ? 'interact' : w2walk ? 'walk' : 'idle';
      A.draw(c, 'worker_1957', A.animFrame('worker_1957', w2anim, (t > T.reach ? t - T.reach : t) * 1000), Math.round(this.w2.x), FLOOR_Y, { flip: true });
      if (t > T.radio && t < T.radio + 2.5 && Math.floor(t * 4) % 2) gfx.text('* RADIO *', b, 120, '#f3c66e', { align: 'center' });
      if (t < T.day + 2.6) gfx.text('THE PLYMOUTH LINE', 128, 12, '#eee7d4', { align: 'center' });
    } else if (t < T.night) {
      // nothing: the cut is the point. A ringing line across the dark.
      if (t < T.cut1 + 0.12) { c.fillStyle = '#fff3e2'; c.fillRect(0, 0, 256, 240); }
    } else if (t < T.cut2) {
      A.draw(c, 'factory_night', 0, 0, 0);
      // the one lamp still on, pooling on the line around her
      c.fillStyle = '#6e4618';
      for (let y = 150; y < 214; y++) for (let x = 40; x < 216; x++) { const e = Math.hypot((x - 128) / 90, (y - 192) / 22); if (e < 1 && bayer(x, y) < (1 - e) * 0.6) c.fillRect(x, y, 1, 1); }
      A.draw(c, 'christine_garage', 2, 128, LINE_Y);
      if (t > T.door + 0.2) { // dome light through the glass
        c.fillStyle = Math.floor(t * 9) % 5 ? '#f3c66e' : '#d0913a';
        for (let y = 162; y < 170; y++) for (let x = 106; x < 142; x++) if (bayer(x, y) < 0.35 && (x + y) % 2) c.fillRect(x, y, 1, 1);
      }
      if (t > T.flare && (t > T.flare + 0.4 || Math.floor(t * 16) % 2)) A.draw(c, 'christine_garage_lights', 0, 128, LINE_Y);
      if (!this.w3.hidden) A.draw(c, 'worker_1957', A.animFrame('worker_1957', this.w3.x < 96 ? 'walk' : 'idle', t * 1000), Math.round(this.w3.x), FLOOR_Y);
      if (t < T.night + 2.4) gfx.text('AFTER THE LAST SHIFT', 128, 12, '#8592a8', { align: 'center' });
    } else if (t > T.title) {
      const k = Math.min(1, (t - T.title) / 1.4), tw = A.get('title_word');
      A.draw(c, 'title_word', 0, Math.round(128 - (tw.frame_width || A.img('title_word').width) / 2), 86);
      if (k < 1) c.drawImage(fadeLayer(Math.round((1 - k) * 16)), 0, 0);
      if (t > T.prompt && t < T.her && Math.floor(t * 2) % 2) gfx.text('PRESS {A}', 128, 178, '#fbfcf6', { align: 'center' });
    }
    if (g.input.locked) { drawPossessionFX(gfx, t, 0.7); drawPad(gfx, g.input, 6, 6, t, 'SHE PRESSES START'); }
    if (this.skip > 0) gfx.text('HOLD {A} TO SKIP', 250, 230, '#55617e', { align: 'right', shadow: null });
    if (this.leaving) c.drawImage(fadeLayer(Math.min(16, Math.round(this.leaving * 20))), 0, 0);
  }
}
