// Prologue: Detroit, 1957. A timeline cinematic (no extended tutorial, per the brief):
//   card -> the line by day: buckskin-beige Furies roll past, then one red one; the line halts; her radio
//   switches itself on, her lamps light, an inspector leans in under her raised hood, the prop rod slips, the
//   radio cuts out and the hood hangs there a beat, then slams down on him -> hard white cut on contact (implied, never shown)
//   -> a beat of black -> CHRISTINE title.
// Then the first meta beat: if the player doesn't press START, she presses it for them.
// Hold ENTER to skip to the title.
import { fadeLayer } from '../engine/gfx.js';
import { drawPad, drawPossessionFX } from '../ui/possession.js';

const T = { card: 0, day: 3.2, halt: 12, radio: 13.4, lamps: 14.6, reach: 15.6, creak: 15.95, slam: 16.95, cut1: 17.1, title: 19, prompt: 21, her: 24.4, go: 25.8 };
const LINE_Y = 190, FLOOR_Y = 206, INSPECT_X = 180;   // the inspector stands at her front fender

export class PrologueScene {
  constructor(game) { this.g = game; }
  enter() {
    this.t = 0; this.skip = 0; this.fired = new Set(); this.leaving = 0;
    this.w1 = { x: 40, face: 1 }; this.w2 = { x: 236, face: -1 };
    this.g.audio.stopMusic();
  }
  exit() { this.g.input.unlock(); }
  once(k, fn) { if (!this.fired.has(k)) { this.fired.add(k); fn(); } }
  hoodFrame() {
    const t = this.t;
    if (t < T.creak) return 0;
    if (t < T.slam) return t < T.creak + 0.12 && Math.floor(t * 30) % 2 ? 0 : 4;   // a jolt as the rod slips, then she just hangs there
    return Math.min(3, 1 + Math.floor((t - T.slam) / 0.05));
  }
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
    if (t > T.halt + 0.6) this.w2.x = Math.max(INSPECT_X, 236 - (t - T.halt - 0.6) * 30);
    if (t > T.radio) this.once('radio', () => { A.static(0.5); A.play('radio'); this.w1.face = 1; });
    if (t > T.lamps) this.once('lamps', () => A.sfx('lamps'));
    if (t > T.creak) this.once('creak', () => { A.sfx('creak'); A.stopMusic(); });   // the rod slips; her radio goes quiet
    if (t > T.slam) this.once('slam', () => A.sfx('scrape'));
    if (t > T.cut1) this.once('cut1', () => { A.stopMusic(); A.sfx('impact', 1); A.sfx('denied'); });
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
          A.draw(c, 'christine_hood', this.hoodFrame(), x, LINE_Y);
          if (t > T.lamps && (t > T.lamps + 0.5 || Math.floor(t * 14) % 2)) A.draw(c, 'christine_garage_lights', 0, x, LINE_Y);
        } else A.draw(c, 'fury_beige_open', 0, x, LINE_Y);
      }
      A.draw(c, 'worker_1957', A.animFrame('worker_1957', t > T.radio ? 'idle' : 'pose', t * 1000), this.w1.x, FLOOR_Y, { flip: this.w1.face < 0 });
      const w2walk = t > T.halt + 0.6 && this.w2.x > INSPECT_X;
      const w2anim = t > T.reach ? 'interact' : w2walk ? 'walk' : 'idle';
      const lean = t > T.reach ? Math.min(1, (t - T.reach) / 0.25) : 0;   // steps up to the line and leans in under the hood
      A.draw(c, 'worker_1957', A.animFrame('worker_1957', w2anim, (t > T.reach ? t - T.reach : t) * 1000), Math.round(this.w2.x - lean * 5), Math.round(FLOOR_Y - lean * 9), { flip: true });
      // he's leaning into the bay: her raised hood (and the engine) stay in front of his head and shoulders
      if (t > T.reach) { c.save(); c.beginPath(); c.rect(b + 20, 0, 70, LINE_Y - 18); c.clip(); A.draw(c, 'christine_hood', this.hoodFrame(), b, LINE_Y); c.restore(); }
      if (t > T.radio && t < T.radio + 2.5 && Math.floor(t * 4) % 2) gfx.text('* RADIO *', b, 120, '#f3c66e', { align: 'center' });
      if (t < T.day + 2.6) gfx.text('THE PLYMOUTH LINE', 128, 12, '#eee7d4', { align: 'center' });
    } else if (t < T.title) {
      // nothing: the cut is the point. A ringing line across the dark, then the title.
      if (t < T.cut1 + 0.12) { c.fillStyle = '#fff3e2'; c.fillRect(0, 0, 256, 240); }
    } else {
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
