// Chapter 3's last beat: Friday night, Dennis returns the kickoff. A scrolling side view of the field:
// hold RIGHT to run, A to juke a tackler in his window (a missed juke costs ground, never a game over).
// At the far end, past the fence, a red-and-white Fury sits in the lot with two heads close in the glass.
// Her lamps flare across the field and Dennis cannot look away: the pad stops answering. The hit comes
// from behind, off-screen; a white cut and silence imply it, nothing is shown.
import { fadeLayer, bayer } from '../engine/gfx.js';
import { drawPad, drawPossessionFX } from '../ui/possession.js';

export class FootballScene {
  constructor(game) { this.g = game; }
  enter() {
    const g = this.g; this.S = g.assets.get('rockbridge_field').scene; this.G = g.assets.data.chapter3.game;
    this.d = { x: 40, face: 1, walking: false, hop: 0, anim: 0 };
    this.tk = this.G.tacklers.map(x => ({ x, state: 'wait', t: 0 }));
    this.cam = 0; this.t = 0; this.fade = 1; this.flash = 0; this.pos = null; this.cut = null; this.banner = { text: 'ROCKBRIDGE RECEIVES', t: 2.4 };
    g.audio.stopMusic(); g.audio.sfx('blip'); g.input.unlock();
  }
  exit() { this.g.input.unlock(); }
  update(dt, input) {
    const g = this.g, G = this.G, d = this.d, S = this.S;
    this.t += dt; this.fade = Math.max(0, this.fade - dt * 1.5); this.flash = Math.max(0, this.flash - dt * 2.5); this.banner.t -= dt;
    if (this.cut) {
      this.cut.t += dt;
      if (this.cut.t > 3.2 && !this.cut.done) { this.cut.done = true; g.ch3EndGame(); }
      return;
    }
    if (this.pos) return this.updatePossession(dt);
    if (input.pressed('start') && !input.locked) { g.go('title'); return; }
    const ax = input.held('right') ? 1 : input.held('left') ? -0.5 : 0;
    d.walking = ax !== 0; if (ax) d.x = Math.max(20, Math.min(640, d.x + ax * G.run * dt));
    d.anim += dt * 1000 * (ax > 0 ? 1.4 : 1); d.hop = Math.max(0, d.hop - dt);
    if (input.pressed('a') && d.hop <= 0) {
      d.hop = 0.34; g.audio.sfx('skid', 0.3);
      const k = this.tk.find(k => k.state === 'run' && k.x - d.x > G.window[0] && k.x - d.x < G.window[1]);
      if (k) { k.state = 'beat'; k.t = 0; g.ch3.jukes++; g.audio.sfx('confirm'); this.banner = { text: ['JUKE!', 'AND ANOTHER!'][Math.min(1, g.ch3.jukes - 1)], t: 1 }; }
    }
    for (const k of this.tk) {
      k.t += dt;
      if (k.state === 'wait' && k.x - d.x < 190) { k.state = 'run'; k.t = 0; }
      else if (k.state === 'run') {
        k.x -= G.tackler_speed * dt;
        if (k.x - d.x < G.window[0]) { // brought down: lose a few yards, line up again
          g.audio.sfx('impact', 0.35); this.flash = 0.3; this.banner = { text: 'DOWN - GO AGAIN', t: 1.2 };
          d.x = Math.max(20, d.x - 48); k.x = d.x + 210; k.state = 'wait';
        }
      } else if (k.state === 'beat') k.x -= 120 * dt;
    }
    if (d.x > G.seize_x) this.seize();
    this.cam += (Math.max(0, Math.min(this.S.carX - 200, d.x - 96)) - this.cam) * Math.min(1, dt * 6);
  }
  seize() {
    const g = this.g;
    this.pos = { t: 0, hitter: null }; this.d.walking = false;
    g.audio.sfx('seize'); g.audio.sfx('lamps'); g.audio.static(0.4);
    g.input.lock(() => ({})); g.input.apply();          // whatever the player presses, he stays looking
  }
  updatePossession(dt) {
    const g = this.g, p = this.pos, d = this.d;
    p.t += dt;
    this.cam += (this.S.carX - 200 - this.cam) * Math.min(1, dt * 2);
    if (p.t > this.G.hit_after && !p.hitter) { p.hitter = { x: this.cam - 24 }; }
    if (p.hitter) {
      p.hitter.x += 300 * dt;
      if (p.hitter.x >= d.x - 8) { this.cut = { t: 0 }; this.pos = null; g.audio.sfx('impact', 1); g.audio.stopMusic(); g.input.unlock(); g.ch3.go('end'); }
    }
  }
  draw(gfx) {
    const g = this.g, c = gfx.ctx, A = g.assets, S = this.S, d = this.d, t = this.t;
    if (this.cut) {
      c.fillStyle = this.cut.t < 0.12 ? '#fff7d6' : '#000'; c.fillRect(0, 0, 256, 240);
      if (this.cut.t > 1.2) gfx.text('...', 128, 116, '#344357', { align: 'center' });
      return;
    }
    const cam = Math.round(this.cam);
    c.drawImage(A.img('rockbridge_field'), cam, 0, 256, 240, 0, 0, 256, 240);
    // Christine in the lot past the end zone, nose toward the field
    const lit = this.pos && (this.pos.t > 0.5 || Math.floor(this.pos.t * 16) % 2);
    A.draw(c, 'christine_far', lit ? 1 : 0, S.carX - cam, S.lotY, { flip: true });
    if (lit) this.glare(c, S.carX - 30 - cam, S.lotY - 8, Math.min(1, this.pos.t / 0.8));
    for (const k of this.tk) {
      if (k.x - cam < -30 || k.x - cam > 290) continue;
      const anim = k.state === 'beat' ? 'interact' : k.state === 'run' ? 'walk' : 'idle';
      if (k.state === 'beat') c.globalAlpha = Math.max(0, 1 - k.t * 1.5);
      A.draw(c, 'opponent', A.animFrame('opponent', anim, k.t * 1000 * 1.4), Math.round(k.x - cam), S.walkY, { flip: true });
      c.globalAlpha = 1;
    }
    const hopY = d.hop > 0 ? Math.round(Math.sin((1 - d.hop / 0.34) * Math.PI) * 7) : 0;
    A.draw(c, 'dennis_football', A.animFrame('dennis_football', d.walking ? 'walk' : 'idle', d.anim), Math.round(d.x - cam), S.walkY - hopY);
    if (this.pos?.hitter) A.draw(c, 'opponent', A.animFrame('opponent', 'walk', t * 2000), Math.round(this.pos.hitter.x - cam), S.walkY);
    if (this.flash > 0) c.drawImage(fadeLayer(Math.round(this.flash * 20), '#fff3e2'), 0, 0);
    if (this.banner.t > 0) { const w = this.banner.text.length * 6 + 16; gfx.frame(128 - w / 2, 12, w, 18); gfx.text(this.banner.text, 128, 17, '#f3c66e', { align: 'center' }); }
    if (!this.pos && this.t < 7) gfx.text('HOLD RIGHT: RUN    {A}: JUKE', 128, 36, '#b9c4d2', { align: 'center' });
    if (this.pos) { drawPossessionFX(gfx, this.pos.t, Math.min(0.8, this.pos.t / 1.2)); drawPad(gfx, g.input, 6, 6, this.pos.t, "HE CAN'T LOOK AWAY"); }
    if (this.fade > 0) c.drawImage(fadeLayer(Math.round(this.fade * 16)), 0, 0);
  }
  // her high beams thrown across the field: a widening dithered wedge toward the player
  glare(c, x0, y0, k) {
    for (let x = Math.max(0, Math.floor(x0 - 260)); x < Math.min(256, x0); x++) {
      const along = (x0 - x) / 260, spread = 3 + along * 70;
      for (let y = Math.max(0, Math.floor(y0 - spread * 0.5)); y < Math.min(240, y0 + spread); y++) {
        const across = Math.abs(y - (y0 + spread * 0.25)) / spread, v = (1 - across) * (1 - along * 0.6) * k;
        if (v > 0 && bayer(x, y) < v * 0.55) { c.fillStyle = v > 0.6 ? '#fff7d6' : '#d8d0a8'; c.fillRect(x, y, 1, 1); }
      }
    }
  }
}
