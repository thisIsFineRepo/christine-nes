// Chapter 6, "Night Vengeance", the station: the burning Fury, where the film puts it. Arnie is three hundred
// miles away on Darnell's parts run (his alibi), so nobody is at the wheel.
//   station: she rolls into the dark forecourt and stops; Buddy, Rich Cholony and Don Vandenberg see her whole
//            again and empty. Her lamps flare. You hold GAS to rev her (leave it and she revs herself), she rams
//            the pumps: a white cut, then she rolls out of it burning. Rich and Vandenberg are struck off her list.
//   (the player then drives her, burning, across town: the drive scene with a driverless, burning def)
//   road:    Buddy's view down the road, she comes at him in NES size-steps; white. Nothing is shown.
// Hold ENTER to skip a shot.
import { fadeLayer } from '../engine/gfx.js';
import { Premonition } from './premonition.js';
import { drawPossessionFX, drawPad } from '../ui/possession.js';
import { K, LABELS } from '../engine/input.js';

export class VengeanceScene {
  constructor(game) { this.g = game; this.prem = new Premonition(); }
  enter() {
    const g = this.g; this.phase = g.vengeancePhase || 'station'; this.t = 0; this.skip = 0; this.fired = new Set(); this.leaving = 0;
    this.V = g.assets.data.chapter6.station; this.buddy = { x: 196, face: -1, anim: 'idle', run: 0 };
    this.others = [{ id: 'richie', x: 166, face: -1, anim: 'idle' }, { id: 'vandenberg', x: 228, face: -1, anim: 'idle' }];
    this.rev = 0; this.revWait = 0; this.revved = false; this.padT = 0;
    this.prem.reset(); g.audio.stopMusic(); g.input.unlock();
  }
  once(k, fn) { if (!this.fired.has(k)) { this.fired.add(k); fn(); } }
  update(dt, input) {
    const g = this.g, V = this.V, A = g.audio;
    if (g.dialogue.open) { g.dialogue.update(dt, input); return; }
    this.t += dt; this.dt = dt;
    if (input.rawHeld('a') || input.rawHeld('start')) this.skip += dt; else this.skip = 0;
    if (this.leaving) { this.leaving += dt; if (this.leaving > 0.6) this.next(); return; }
    if (this.phase === 'road') {
      if (this.t < 0.1) this.once('roar', () => { A.sfx('roar', 1); A.sfx('ignite'); });
      if (Math.random() < dt * 6) A.sfx('crackle');
      if (this.t > 2.7 || this.skip > 0.8) this.once('white', () => { A.sfx('impact', 0.6); this.leaving = 0.001; });
      return;
    }
    const t = this.t;
    if (this.skip > 0.8 && t < V.boom && (this.revved || t < V.rev)) { this.t = V.boom; this.revved = true; this.fired.add('stop'); this.fired.add('lamps'); }
    // the rev: she waits at the line for you. Hold GAS. Leave it, and she does it without you.
    const C6 = g.assets.data.chapter6;
    if (t >= V.rev && !this.revved) {
      this.t = V.rev; this.revWait += dt; this.padT = Math.max(0, this.padT - dt);
      const auto = this.revWait > C6.rev_auto;
      if (input.held('up') || (LABELS.mode === 'pad' && input.held('a')) || auto) this.rev = Math.min(1, this.rev + dt / C6.rev_secs);
      else this.rev = Math.max(0, this.rev - dt * 0.6);
      if (auto && !this.autoSaid) { this.autoSaid = true; this.padT = 2; A.sfx('seize'); }
      A.engine(true, 20 + this.rev * 110, 0.4 + this.rev * 0.6, 0);
      if (this.rev >= 1) { this.revved = true; this.prompt = null; this.skip = 0; }
      else this.prompt = 'HOLD {GAS}: REV HER';
      return;
    }
    this.prompt = null;
    if (t < V.roll_in) A.engine(true, 20 * (1 - t / V.roll_in), 0.3, 0);
    if (t > V.roll_in) this.once('stop', () => { A.engine(true, 0, 0, 0); g.dialogue.say('ch6_buddy_sees'); });
    if (t > V.lamps) this.once('lamps', () => { A.sfx('lamps'); A.static(0.4); });
    if (t > V.lamps + 0.3 && t < V.rev) { this.buddy.x += 8 * dt; this.buddy.anim = 'walk'; for (const o of this.others) { o.x += 6 * dt; o.anim = 'walk'; } }  // backing away, still facing her
    if (t > V.rev) this.once('rev', () => { A.sfx('roar', 1); this.buddy.face = 1; });
    if (t > V.rev) { this.buddy.x += 70 * dt; this.buddy.anim = 'walk'; for (const o of this.others) { o.face = 1; o.x += 52 * dt; o.anim = 'walk'; } } // they run
    if (t > V.ram) A.engine(true, 120, 1, 0);
    if (t > V.boom) this.once('boom', () => { A.engine(false); A.sfx('impact', 1); A.sfx('ignite'); A.sfx('crackle'); g.ch6?.strike('richie', 'vandenberg'); });
    if (t > V.boom && Math.random() < dt * 6) A.sfx('crackle');
    if (t > V.boom + 0.5 + V.burn_hold || (this.skip > 0.8 && t > V.boom + 0.6)) this.once('chase', () => { this.leaving = 0.001; });
  }
  next() {
    const g = this.g, C = g.assets.data.chapter6;
    if (this.phase === 'station') {
      g.cond.set(0);
      g.driveDef = { banner: C.chase.banner, objective: C.chase.objective, goal: C.chase.goal, burning: true, dry: true, autoEnd: true,
        onDone: () => { g.driveDef = null; g.vengeancePhase = 'road'; g.go('vengeance'); } };
      g.go('drive');
    } else {
      g.vengeancePhase = 'station'; g.ch6?.strike('buddy');
      g.card = { lines: C.after_card, hold: 5, next: () => g.ch6 ? g.startJunkins() : (g.card = { lines: C.end_card, hold: 8, next: 'title' }, g.go('card')) };
      g.go('card');
    }
  }
  // the pumps she rammed, still burning behind her: ragged flame columns from the island, dithered hot-to-dark
  pumpFire(c, t) {
    const cols = ['#5e1414', '#8e1d18', '#dc4b22', '#f6952b', '#ffd24a', '#fff7d6'];
    for (const [x0, x1] of [[104, 124], [150, 168]]) for (let x = x0; x < x1; x++) {
      const h = 18 + Math.round(10 * Math.sin(x * 0.7 + t * 9) * Math.sin(x * 0.31 - t * 5)) + ((x * 7) % 5);
      for (let y = 0; y < h; y++) {
        const k = y / h, v = 1 - k;
        if (((x + y + Math.floor(t * 20)) & 3) === 0 && k > 0.6) continue;
        c.fillStyle = cols[Math.min(5, Math.floor(v * 6 * (0.75 + 0.25 * Math.sin(t * 23 + x))))];
        c.fillRect(x, 148 - y, 1, 1);
      }
    }
  }
  carX() {
    const V = this.V, t = this.t;
    if (t < V.roll_in) { const k = t / V.roll_in; return Math.round(-70 + (V.stop_x + 70) * (1 - (1 - k) ** 2)); }
    if (t < V.ram) return V.stop_x + (t > V.rev ? Math.round(Math.sin(t * 60)) : 0);
    return Math.round(V.stop_x + (t - V.ram) ** 2 * 260);
  }
  draw(gfx) {
    const g = this.g, c = gfx.ctx, A = g.assets, V = this.V, t = this.t;
    c.fillStyle = '#000'; c.fillRect(0, 0, 256, 240);
    if (this.phase === 'road') {
      this.prem.drawRoad(gfx, A, t, this.dt || 1 / 60);
    } else if (t < V.boom) {
      const gy = A.get('premonition_station').scene.groundY;
      A.draw(c, 'premonition_station', 0, 0, 0);
      c.drawImage(fadeLayer(7), 0, 0);                                            // the station after closing: lights off
      const x = this.carX(), lit = t > V.lamps && (t > V.lamps + 0.4 || Math.floor(t * 16) % 2);
      for (const o of this.others) if (o.x < 290) A.draw(c, o.id, A.animFrame(o.id, o.anim, t * 1000 * (t > V.rev ? 1.6 : 1)), Math.round(o.x), gy + 2, { flip: o.face < 0 });
      if (this.buddy.x < 290) A.draw(c, 'buddy', A.animFrame('buddy', this.buddy.anim, t * 1000 * (t > V.rev ? 1.6 : 1)), Math.round(this.buddy.x), gy + 2, { flip: this.buddy.face < 0 });
      A.draw(c, 'christine_garage', 2, x, gy);
      if (lit) { A.draw(c, 'christine_garage_lights', 0, x, gy); this.prem.pool(c, x + 90, gy - 2, 70, 10, 0.6, ['#8a8a6a', '#c8c6a8', '#fff7d6']); }
      if (t > V.lamps) drawPossessionFX(gfx, t, Math.min(0.6, (t - V.lamps) / 2));
      this.prem.letterbox(c);
    } else if (t < V.boom + 0.5) {
      c.fillStyle = t < V.boom + 0.15 ? '#fff7d6' : '#000'; c.fillRect(0, 0, 256, 240);
    } else {
      this.prem.drawStation(gfx, A, t - V.boom - 0.5, this.dt || 1 / 60);
      this.pumpFire(c, t);
    }
    g.dialogue.draw(gfx);
    if (this.prompt && !g.dialogue.open) {
      const w = K(this.prompt).length * 6 + 12; gfx.frame(128 - w / 2, 196, w, 18); gfx.text(this.prompt, 128, 201, '#f3c66e', { align: 'center' });
      c.fillStyle = '#1b0a0e'; c.fillRect(88, 216, 80, 5); c.fillStyle = this.rev > 0.85 ? '#e35042' : '#f3c66e'; c.fillRect(89, 217, Math.round(78 * this.rev), 3);
    }
    if (this.padT > 0) drawPad(gfx, g.input, 6, 6, t, "SHE DOESN'T NEED YOU");
    if (this.skip > 0) gfx.text('HOLD {A} TO SKIP', 250, 230, '#55617e', { align: 'right', shadow: null });
    if (this.leaving) c.drawImage(fadeLayer(Math.min(16, Math.round(this.leaving * 27)), this.phase === 'road' ? '#fff7d6' : '#000'), 0, 0);
    if (t < 0.4) c.drawImage(fadeLayer(Math.round((1 - t / 0.4) * 16)), 0, 0);
  }
}
