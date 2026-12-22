// Epilogue: the salvage yard behind Darnell's, the next morning.
//   in      what's left of her sits in the baler. Junkins won't touch it; the press is Dennis's.
//   press   you are Dennis: hold A at the control box and the ram drives her down into a block. Let go and it holds.
//   cube    the ram pulls back. A block of red steel the size of a stove.
//   leave   they walk away. Somewhere in the yard, a radio, through static. "Don't look back."
//   close   the last image: the block, close. The grille flexes. One of her lamps glows from inside the metal. Black.
//   credits original theme; the cast as played in the film; then THE END, and two pairs of lamps blink once in the dark.
import { fadeLayer, bayer } from '../engine/gfx.js';
import { K } from '../engine/input.js';

export class EpilogueScene {
  constructor(game) { this.g = game; }
  enter() {
    const g = this.g; this.sc = g.assets.get('yard').scene; this.C = g.assets.data.epilogue;
    this.t = 0; this.pt = 0; this.timers = []; this.sparks = []; this.p = 0; this.shake = 0; this.leaving = 0; this.black = 0; this.closeF = 0; this.scroll = 0; this.blink = 0;
    this.people = { dennis: { x: this.sc.boxX + 14, face: -1, walk: false }, leigh: { x: 214, face: -1, walk: false }, junkins: { x: 236, face: -1, walk: false } };
    g.input.unlock(); g.audio.stopMusic(); g.audio.engine(false);
    this.phase = 'in'; this.after(1.0, () => this.say('ep_in', () => this.phase = 'press'));
  }
  exit() { this.g.audio.stopMusic(); }
  after(sec, fn) { this.timers.push({ at: this.t + sec, fn }); }
  say(key, then) { this.g.dialogue.say(key, { variant: 'late', onDone: then }); }
  update(dt, input) {
    const g = this.g, D = g.dialogue, A = g.audio;
    if (D.open) { D.update(dt, input); return; }
    this.t += dt; this.pt += dt;
    for (const tm of this.timers.splice(0)) if (this.t >= tm.at) tm.fn(); else this.timers.push(tm);
    this.shake = Math.max(0, this.shake - dt);
    for (const s of this.sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 200 * dt; } this.sparks = this.sparks.filter(s => s.t < 0.5);
    for (const [, p] of Object.entries(this.people)) if (p.walk) { p.x += p.face * 30 * dt; p.anim = (p.anim || 0) + dt * 1000; }
    if (this.phase === 'press') {
      const was = this.p;
      if (input.held('a')) {
        this.p = Math.min(1, this.p + dt / this.C.press_secs); this.shake = 0.05; A.engine(true, 18, 0.6, 0);
        if (Math.random() < dt * 20) this.spark(this.sc.chamber[0] + 30 + this.ramX(), 170 + Math.random() * 30);
        for (const [at, fx] of [[0.12, 'glass'], [0.3, 'creak'], [0.45, 'groan'], [0.6, 'wreck'], [0.75, 'creak'], [0.9, 'groan']]) if (was < at && this.p >= at) { A.sfx(fx, 1); this.shake = 0.3; }
      } else A.engine(false);
      if (this.p >= 1) { A.engine(false); A.sfx('thump'); A.sfx('release'); this.phase = 'cube'; this.pt = 0; this.after(1.6, () => this.say('ep_cube', () => this.after(0.6, () => this.say('ep_leave', () => this.walkOff())))); }
    }
    if (this.phase === 'cube') this.ramBack = Math.min(1, (this.ramBack || 0) + dt / 1.2);
    if (this.phase === 'leave' && this.people.leigh.x < 120 && !this.heard) {
      this.heard = true; A.static(0.6); A.play('radio');
      this.say('ep_radio', () => { for (const p of Object.values(this.people)) p.walk = true; this.after(2.6, () => this.toClose()); });
    }
    if (this.phase === 'close') {
      // the grille flexes twice, then the lamp
      const k = this.pt; this.closeF = k > 5.4 ? 2 : (k > 2.0 && k < 2.15) || (k > 3.3 && k < 3.5) ? 1 : 0;
      if (Math.abs(k - 2.0) < dt || Math.abs(k - 3.3) < dt) A.sfx('creak', 1);
      if (Math.abs(k - 5.4) < dt) { A.sfx('lamps'); A.static(0.3); }
      if (k > 7.4) { this.black = Math.min(1, this.black + dt * 2); A.stopMusic(); }
      if (k > 8.4) this.toCredits();
    }
    if (this.phase === 'credits') {
      const speed = this.C.credits_speed * (input.held('a') ? 4 : 1); this.scroll += speed * dt;
      const end = this.C.credits.length * 12 + 240 + 60;
      if (this.scroll > end && !this.ended) { this.ended = true; this.after(3.2, () => { this.blink = 0.001; A.sfx('lamps'); }); this.after(4.4, () => this.done()); }
      if (this.blink) this.blink += dt;
      if (input.pressed('start')) this.done();
    }
    if (this.leaving) { this.leaving += dt; if (this.leaving > 1.2) { this.leaving = 0; this.g.go('title'); } }
  }
  walkOff() {
    this.phase = 'leave'; this.pt = 0;
    for (const p of Object.values(this.people)) { p.walk = true; p.face = -1; }
    this.people.junkins.x = Math.max(this.people.junkins.x, 250);
  }
  toClose() { this.phase = 'close'; this.pt = 0; this.g.audio.static(0.4); }
  toCredits() { this.phase = 'credits'; this.pt = 0; this.black = 0; this.g.audio.stopMusic(); this.g.audio.play('credits'); const e = this.g.epilogue; if (e) { e.go('credits'); } }
  done() { if (this.leaving) return; const e = this.g.epilogue; if (e) { e.done = true; e.go('end'); } this.leaving = 0.001; }
  ramX() { return Math.round((this.phase === 'cube' || this.phase === 'leave' ? 1 - (this.ramBack || 0) * 0.85 : this.p) * 70); }
  spark(x, y) { for (let i = 0; i < 3; i++) this.sparks.push({ x, y, vx: (Math.random() - 0.3) * 120, vy: -Math.random() * 90, t: 0 }); }
  draw(gfx) {
    const g = this.g, c = gfx.ctx, A = g.assets, sc = this.sc;
    c.fillStyle = '#000'; c.fillRect(0, 0, 256, 240);
    if (this.phase === 'credits') return this.drawCredits(gfx);
    if (this.phase === 'close') {
      A.draw(c, 'cube_close', this.closeF, 0, 0);
      if (this.black) c.drawImage(fadeLayer(Math.round(this.black * 16)), 0, 0);
      return;
    }
    const sx = this.shake > 0 ? Math.round(Math.sin(this.t * 80) * 1) : 0;
    c.save(); c.translate(sx, 0);
    A.draw(c, 'yard', 0, 0, 0);
    // her, in the chamber: the ram drives in from the left and she folds against the far wall
    const [c0, c1] = sc.chamber, gy = sc.groundY, rx = this.ramX();
    if (this.p < 0.9) {
      const w = 1 - 0.55 * this.p, h = 1 - 0.32 * this.p, right = c1 - 4, mid = right - 64 * w;
      c.save(); c.translate(mid, gy - 2); c.scale(w, h); A.draw(c, 'christine_garage', 5, 0, 0); c.restore();
    } else {
      const k = Math.min(1, (this.p - 0.9) / 0.1);
      A.draw(c, 'cube', this.phase === 'leave' && this.heard && Math.floor(this.t * 3) % 7 === 0 ? 1 : 0, c1 - 4 - 32, gy - 2);
      if (k < 1) { c.globalAlpha = 1 - k; c.save(); c.translate(c1 - 4 - 64 * 0.45, gy - 2); c.scale(0.45, 0.68); A.draw(c, 'christine_garage', 5, 0, 0); c.restore(); c.globalAlpha = 1; }
    }
    // the ram plate
    c.fillStyle = '#8a8d94'; c.fillRect(c0 + rx - 6, sc.chamberTop + 2, 6, gy - sc.chamberTop - 6); c.fillStyle = '#5a5e68'; c.fillRect(c0 - 2, sc.chamberTop + 18, rx - 4, 4); c.fillStyle = '#c8ccd0'; c.fillRect(c0 - 2, sc.chamberTop + 18, rx - 4, 1);
    // the chamber's near lip, over her
    c.fillStyle = '#5a5e68'; c.fillRect(c0 - 6, gy - 10, c1 - c0 + 14, 8); c.fillStyle = '#aab0b8'; c.fillRect(c0 - 6, gy - 10, c1 - c0 + 14, 1);
    for (const s of this.sparks) { c.fillStyle = s.t < 0.1 ? '#fff3c2' : '#d0913a'; c.fillRect(Math.round(s.x), Math.round(s.y), 1, 1); }
    for (const [id, p] of Object.entries(this.people)) { if (p.x < -20) continue; A.draw(c, id, A.animFrame(id, p.walk ? 'walk' : this.phase === 'press' && id === 'dennis' && g.input.held('a') ? 'interact' : 'idle', p.anim || this.t * 1000), Math.round(p.x), sc.walkY, { flip: p.face < 0 }); }
    c.restore();
    if (this.phase === 'press' && !g.dialogue.open) {
      const s = K('HOLD {A}: RUN THE PRESS'), w = s.length * 6 + 12; gfx.frame(128 - w / 2, 216, w, 18); gfx.text(s, 128, 221, '#f3c66e', { align: 'center' });
      c.fillStyle = '#1b0a0e'; c.fillRect(88, 206, 80, 5); c.fillStyle = '#f3c66e'; c.fillRect(89, 207, Math.round(78 * this.p), 3);
    }
    g.dialogue.draw(gfx);
    if (this.t < 0.8) c.drawImage(fadeLayer(Math.round((1 - this.t / 0.8) * 16)), 0, 0);
  }
  drawCredits(gfx) {
    const c = gfx.ctx, L = this.C.credits;
    L.forEach(([s, kind], i) => {
      const y = Math.round(240 + i * 12 - this.scroll); if (y < -10 || y > 240) return;
      gfx.text(s, 128, y, kind === 'title' ? '#e35042' : kind === 'role' ? '#f3c66e' : kind === 'head' ? '#eee7d4' : '#b4c0c3', { align: 'center' });
    });
    const endY = Math.round(240 + L.length * 12 + 60 - this.scroll);
    gfx.text('THE END', 128, Math.max(112, endY), '#eee7d4', { align: 'center' });
    // the last movement: two pairs of lamps, once, in the dark
    if (this.blink > 0 && this.blink < 0.7 && (this.blink < 0.12 || this.blink > 0.22)) {
      for (const x of [104, 116, 140, 152]) { c.fillStyle = '#fff3c2'; c.fillRect(x - 3, 150, 6, 5); c.fillRect(x - 2, 149, 4, 7); c.fillStyle = '#ffffff'; c.fillRect(x - 1, 151, 2, 2); }
    }
    if (this.leaving) c.drawImage(fadeLayer(Math.min(16, Math.round(this.leaving * 16))), 0, 0);
  }
}
