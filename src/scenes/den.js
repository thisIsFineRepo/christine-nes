// Chapter 7, "The Last Ride": Will Darnell's den, New Year's night. A tension sequence; nothing is shown.
//   You are Darnell. She is out in his yard, circling; her lamps sweep through his two windows across the floor.
//   LEFT/RIGHT walk; DOWN ducks behind cover (the recliner, the TV, the desk). Caught in the open, she revs and holds
//   the light on him and he backs off. Get to the phone (A): the line hisses, then plays her radio. Her lamps go out.
//   It goes quiet. Then the front wall: a white cut. The morning card says the rest.
import { fadeLayer, bayer } from '../engine/gfx.js';
import { K } from '../engine/input.js';

const COVER = [[28, 66, 150], [94, 132, 158], [192, 256, 108]];   // x0, x1, top of the furniture

export class DenScene {
  constructor(game) { this.g = game; }
  enter() {
    const g = this.g; this.sc = g.assets.get('den').scene; this.C = g.assets.data.chapter7.den;
    this.t = 0; this.phase = 'in'; this.timers = []; this.sweepT = 0; this.hold = 0; this.caught = 0; this.white = 0; this.shake = 0; this.leaving = 0; this.lampsOn = true;
    this.d = { x: this.sc.chairX + 14, face: 1, walking: false, duck: false, anim: 0 };
    g.input.unlock(); g.audio.stopMusic(); g.audio.engine(true, 10, 0.2, 0);
    this.after(0.8, () => this.say('ch7_den_in', () => { this.phase = 'cross'; }));
  }
  exit() { this.g.audio.engine(false); this.g.audio.stopMusic(); }
  after(sec, fn) { this.timers.push({ at: this.t + sec, fn }); }
  say(key, then) { this.g.dialogue.say(key, { onDone: then }); }
  cover() { const x = this.d.x; return COVER.find(([a, b]) => x > a + 4 && x < b - 4); }
  // where her light is on the floor this frame, per window: [x0, x1] or null
  // 0..1 in the half-second before a sweep starts: the windows brighten, the engine note rises
  warning() { if (!this.lampsOn) return 0; const P = this.C.sweep_secs, p = this.sweepT % P; return p > P - 0.8 ? (p - (P - 0.8)) / 0.8 : 0; }
  shafts() {
    if (!this.lampsOn) return [];
    const p = (this.sweepT % this.C.sweep_secs) / this.C.sweep_secs;
    if (p > this.C.on) return [];
    const off = 80 - (p / this.C.on) * 160;
    return this.sc.windows.map(([wx, , ww]) => [wx + off * 1.4 - 4, wx + ww + off * 1.4 + 4, off]);
  }
  update(dt, input) {
    const g = this.g, D = g.dialogue, d = this.d, A = g.audio, C = this.C;
    if (D.open) { D.update(dt, input); return; }
    this.t += dt; this.shake = Math.max(0, this.shake - dt); this.white = Math.max(0, this.white - dt);
    for (const tm of this.timers.splice(0)) if (this.t >= tm.at) tm.fn(); else this.timers.push(tm);
    if (this.leaving) { this.leaving += dt; if (this.leaving > 1.2) g.startCh7Morning(); return; }
    if (this.hold > 0) this.hold -= dt; else this.sweepT += dt;
    d.anim += dt * 1000;
    if (this.phase === 'cross') {
      A.engine(true, 14 + 10 * Math.sin(this.t * 0.7), 0.25, 0);
      d.duck = input.held('down') && !!this.cover();
      const mv = d.duck || this.hold > 0 ? 0 : (input.held('right') ? 1 : 0) - (input.held('left') ? 1 : 0);
      if (mv) { d.x = Math.max(this.sc.walkMin, Math.min(this.sc.walkMax, d.x + mv * C.walk * dt)); d.face = mv; }
      d.walking = !!mv;
      // in the light and not behind anything: she sees him
      this.grace = Math.max(0, (this.grace || 0) - dt);
      if (this.hold <= 0 && this.grace <= 0 && !d.duck && this.shafts().some(([a, b]) => d.x > a && d.x < b)) {
        this.caught++; this.hold = C.caught_hold; this.grace = C.caught_hold + C.grace; this.shake = 0.3; A.sfx('roar', 0.9); A.sfx('heart'); A.engine(true, 90, 1, 0);
        d.x = Math.max(this.sc.walkMin, d.x - C.push); d.face = 1;
        if (this.caught === 1) this.say('ch7_den_caught');
      }
      if (d.x >= this.sc.phoneX - 10 && input.pressed('a')) {
        this.phase = 'phone'; d.walking = false; d.face = 1; A.sfx('handle');
        A.play('radio');
        this.say('ch7_phone', () => {
          A.stopMusic(); this.lampsOn = false; A.engine(false); A.sfx('lamps');
          this.after(this.C.quiet, () => this.say('ch7_quiet', () => {
            A.engine(true, 40, 0.6, 0); A.sfx('roar', 1);
            this.after(1.1, () => { A.engine(true, 160, 1, 0); this.shake = 0.6; this.lampsOn = 'wall'; });
            this.after(1.7, () => { A.engine(false); A.sfx('impact', 1); this.white = 1.2; this.phase = 'cut'; g.ch7?.go('morning'); this.after(1.6, () => { this.leaving = 0.001; }); });
          }));
        });
      }
    }
  }
  draw(gfx) {
    const g = this.g, c = gfx.ctx, A = g.assets, d = this.d, sc = this.sc;
    const sx = this.shake > 0 ? Math.round(Math.sin(this.t * 80) * 2) : 0;
    c.save(); c.translate(sx, 0);
    A.draw(c, 'den', 0, 0, 0);
    // the shafts of her headlights, window to floor
    const sh = this.shafts(); if (sh.length) this.shaft(c, sh[0]);
    const wn = this.warning(); if (wn > 0) for (const [wx, wy, ww, wh] of sc.windows) for (let y = wy; y < wy + wh; y++) for (let x = wx; x < wx + ww; x++) if (bayer(x, y) < wn * 0.3) { c.fillStyle = '#8a8466'; c.fillRect(x, y, 1, 1); }
    if (this.lampsOn === 'wall') { c.drawImage(fadeLayer(Math.min(10, Math.round((this.t % 1) * 20)), '#fff3c2'), 0, 0); }
    // Darnell
    const id = 'darnell', f = d.walking ? A.animFrame(id, 'walk', d.anim) : this.phase === 'phone' ? A.animFrame(id, 'pose', d.anim) : A.animFrame(id, 'idle', d.anim * (this.hold > 0 ? 3 : 1));
    c.save(); c.translate(Math.round(d.x), d.duck ? sc.groundY - 2 : sc.walkY); if (d.duck) c.scale(1, 0.7);
    A.draw(c, id, f, 0, 0, { flip: d.face < 0 }); c.restore();
    // ducking: the furniture he's behind is drawn back over him
    const cv = d.duck && this.cover();
    if (cv) { const [a, b, top] = cv; c.drawImage(A.img('den'), a, top, b - a, sc.groundY - top, a, top, b - a, sc.groundY - top); }
    c.restore();
    if (this.white > 0) c.drawImage(fadeLayer(this.white > 0.7 ? 16 : Math.round(this.white / 0.7 * 16), this.white > 0.7 ? '#fff7d6' : '#000'), 0, 0);
    if (this.phase === 'cut' && this.white <= 0) { c.fillStyle = '#000'; c.fillRect(0, 0, 256, 240); }
    g.dialogue.draw(gfx);
    if (this.phase === 'cross' && !g.dialogue.open) {
      gfx.text('GET TO THE PHONE', 8, 6, '#f3c66e');
      const p = d.x >= sc.phoneX - 10 ? '{A}: PHONE' : 'LEFT/RIGHT: MOVE   DOWN: DUCK BEHIND COVER';
      const w = K(p).length * 6 + 12; gfx.frame(128 - w / 2, 216, w, 18); gfx.text(p, 128, 221, '#f3c66e', { align: 'center' });
    }
    if (this.leaving) c.drawImage(fadeLayer(Math.min(16, Math.round(this.leaving * 16))), 0, 0);
  }
  // one window's beam: lit glass, a faint shaft through the air, a hard pool on the carpet
  shaft(c, [, , off]) {
    const hot = this.hold > 0;
    for (const [wx, wy, ww, wh] of this.sc.windows) {
      for (let y = wy; y < 240; y++) {
        const k = (y - wy) / (240 - wy), x0 = Math.round(wx + off * 1.4 * k - 4 * k), x1 = Math.round(wx + ww + off * 1.4 * k + 4 * k);
        const dens = y < wy + wh ? 0.35 : y >= this.sc.groundY ? (hot ? 0.7 : 0.5) : 0.1;
        for (let x = Math.max(0, x0); x < Math.min(256, x1); x++) if (bayer(x, y) < dens) { c.fillStyle = y >= this.sc.groundY ? '#d8cc9a' : '#fff3c2'; c.fillRect(x, y, 1, 1); }
      }
    }
  }
}
