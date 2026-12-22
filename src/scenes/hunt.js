// Chapter 6, "Night Vengeance", first night: Moochie Wells, the first name on her list. Nobody is at the wheel.
//   intro    a night street. Moochie walks home under the streetlamp. Her lamps are off.
//   stalk    you drive her (RIGHT gas, LEFT brake/reverse, A flares the lamps). Once he sees her he runs for the
//            covered loading dock at Decatur Wholesale: five feet of clearance, too low for a '58 Fury.
//   squeeze  hold RIGHT and she forces herself in under the slab: the roof shears off against it, glass bursts,
//            the damage model climbs. When she reaches the back wall: a white cut. Nothing is shown.
//   backout  hold LEFT: she scrapes back out onto the street, crushed to the doors.
//   heal     hold SELECT, under the streetlamp, and she rebuilds herself in the road. Then she drives off.
import { fadeLayer } from '../engine/gfx.js';
import { K } from '../engine/input.js';
import { drawPossessionFX } from '../ui/possession.js';

export class HuntScene {
  constructor(game) { this.g = game; }
  enter() {
    const g = this.g, C = this.C = g.assets.data.chapter6.alley, sc = this.sc = g.assets.get('alley').scene;
    this.t = 0; this.pt = 0; this.phase = 'intro'; this.timers = []; this.sparks = []; this.flash = 0; this.white = 0; this.shake = 0;
    this.car = { x: C.car_start, v: 0 }; this.lamps = 0; this.letter = 0; this.prompt = null; this.leaving = 0;
    this.m = { x: C.moochie_x, face: 1, state: 'walk', anim: 0, gone: false };
    g.cond.set(0); g.cond.charge = 1; g.input.unlock(); g.audio.stopMusic(); g.audio.rain?.(0, false);
    this.after(0.8, () => this.say('ch6_alley', () => { this.phase = 'stalk'; this.pt = 0; }));
  }
  exit() { this.g.audio.engine(false); this.g.input.unlock(); }
  after(sec, fn) { this.timers.push({ at: this.t + sec, fn }); }
  say(key, then) { this.g.dialogue.say(key, { variant: 'late', onDone: then }); }
  go(p) { this.phase = p; this.pt = 0; }
  front() { return this.car.x + 61; }          // her nose
  cabin() { return this.car.x + 26; }          // the windscreen pillar: where the slab bites first
  update(dt, input) {
    const g = this.g, D = g.dialogue, C = this.C, sc = this.sc, car = this.car, m = this.m, A = g.audio;
    if (D.open) { D.update(dt, input); return; }
    this.t += dt; this.pt += dt;
    for (const tm of this.timers.splice(0)) if (this.t >= tm.at) tm.fn(); else this.timers.push(tm);
    this.flash = Math.max(0, this.flash - dt); this.shake = Math.max(0, this.shake - dt); this.lamps = Math.max(0, this.lamps - dt);
    this.white = Math.max(0, this.white - dt);
    this.updateSparks(dt);
    if (this.leaving) { this.leaving += dt; if (this.leaving > 1) this.done(); return; }
    m.anim += dt * 1000;
    // Moochie
    if (!m.gone) {
      if (m.state === 'walk') m.x += C.moochie_walk * dt;
      if (m.state === 'run') {
        m.x += C.moochie_run * dt; m.face = 1;
        if (m.x >= sc.deadEnd - 8) { m.x = sc.deadEnd - 8; m.state = 'trapped'; m.face = -1; }
      }
      if (m.state === 'turn') { m.face = -1; }
    }
    const right = input.held('right') || input.held('up'), left = input.held('left') || input.held('down');
    if (this.phase === 'stalk') {
      this.prompt = 'RIGHT: DRIVE   {A}: LIGHTS';
      if (input.pressed('a')) { this.lamps = 1.6; A.sfx('lamps'); }
      const acc = right ? C.accel : left ? -C.accel * 1.4 : -Math.sign(car.v) * 60;
      car.v = Math.max(-40, Math.min(C.max_speed, car.v + acc * dt)); if (!right && !left && Math.abs(car.v) < 3) car.v = 0;
      car.x += car.v * dt;
      if (car.x < C.car_start) { car.x = C.car_start; car.v = 0; }
      A.engine(true, Math.abs(car.v), right ? 0.8 : 0.1, 0);
      // he hears her, or she lights him up
      const gap = m.x - this.front();
      if (m.state === 'walk' && (gap < C.notice || (this.lamps > 0 && gap < 220))) {
        m.state = 'turn'; car.v = Math.min(car.v, 20); A.sfx('gasp');
        this.say('ch6_moochie_sees', () => { m.state = 'run'; A.sfx('heart'); this.lamps = 2; A.sfx('lamps'); });
      }
      // she herds him; she doesn't catch him in the open
      if (m.state === 'run' || m.state === 'turn') { const lim = m.x - 74; if (this.front() > lim) { car.x = lim - 61; car.v = Math.min(car.v, C.moochie_run); } }
      if (m.state === 'trapped' && !this.trappedSaid) { this.trappedSaid = true; this.say('ch6_moochie_trapped'); }
      if (this.cabin() >= sc.bayX0 - 6) { car.x = sc.bayX0 - 6 - 26; car.v = 0; if (m.state === 'trapped') { this.go('squeeze'); A.sfx('thump'); this.shake = 0.3; } }
    } else if (this.phase === 'squeeze') {
      this.prompt = 'HOLD RIGHT: FORCE IN';
      A.engine(true, right ? 30 : 4, right ? 1 : 0.2, 0);
      if (right) {
        this.sq0 ??= car.x; car.x += C.squeeze_speed * dt; this.shake = 0.08;
        const k = Math.min(1, (car.x - this.sq0) / Math.max(1, m.x - 8 - 61 - this.sq0));   // how far in she's forced herself
        g.cond.set(Math.max(g.cond.damage, C.squeeze_max * k));
        if (Math.random() < dt * 30) this.spark(sc.bayX0 - 4 + Math.random() * (this.cabin() - sc.bayX0 + 4), sc.lintelY, Math.random() < 0.3);
        if (Math.floor(this.t * 5) !== Math.floor((this.t - dt) * 5)) A.sfx(Math.random() < 0.5 ? 'creak' : 'thump');
      }
      if (this.front() >= m.x - 8 && !m.gone) {
        m.gone = true; this.white = 1.4; A.engine(false); A.sfx('impact', 1); this.g.ch6?.strike('moochie');
        this.after(2.2, () => { this.go('backout'); });
        this.go('cut');
      }
    } else if (this.phase === 'backout') {
      this.prompt = 'HOLD LEFT: BACK OUT';
      A.engine(true, left ? 20 : 3, left ? 0.7 : 0.1, 0);
      if (left) {
        car.x -= C.reverse_speed * dt;
        if (this.cabin() > sc.bayX0 - 6 && Math.random() < dt * 24) { this.spark(sc.bayX0 - 4 + Math.random() * 30, sc.lintelY, false); this.shake = 0.06; }
        if (Math.floor(this.t * 4) !== Math.floor((this.t - dt) * 4)) A.sfx('creak');
      }
      if (this.front() < sc.bayX0 - 30) { A.engine(true, 0, 0, 0); this.go('heal'); this.say('ch6_heal'); }
    } else if (this.phase === 'heal') {
      const cond = g.cond;
      this.prompt = cond.damage > 0.001 ? 'HOLD {SELECT}: HEAL' : null;
      if (!cond.regenActive && cond.charge < 0.5) cond.charge = 1;
      cond.update(dt, input.held('select'), 0);
      this.letter += ((cond.regenActive ? 1 : 0) - this.letter) * Math.min(1, dt * 4);
      for (const e of cond.drain()) {
        if (e.type === 'regen_start') A.sfx('mend_start');
        if (e.type === 'regen_frame') { A.sfx('creak'); A.sfx('groan', e.frame); this.shake = 0.12; }
        if (e.type === 'regen_interrupt') A.sfx('mend_stop');
        if (e.type === 'regen_complete') {
          A.sfx('mend_done'); this.lamps = 3; A.sfx('lamps');
          this.after(1.2, () => { A.sfx('roar', 0.8); this.go('away'); });
        }
      }
      if (cond.regenActive && Math.random() < dt * 30) this.spark(car.x - 50 + Math.random() * 100, this.sc.groundY - 10 - Math.random() * 30, Math.random() < 0.4);
    } else if (this.phase === 'away') {
      this.prompt = null; this.lamps = 1; car.v = Math.min(140, car.v + 160 * dt); car.x -= car.v * dt;
      A.engine(true, car.v, 1, 0);
      if (this.pt > 1.6 && !this.leaving) this.leaving = 0.001;
    } else this.prompt = null;
  }
  done() {
    const g = this.g, C = g.assets.data.chapter6;
    g.audio.engine(false); g.ch6?.go('station');
    g.startStation();
  }
  spark(x, y, glass) { for (let i = 0; i < 3; i++) this.sparks.push({ x, y, vx: (Math.random() - 0.5) * 90, vy: -Math.random() * 70, t: 0, glass }); }
  updateSparks(dt) { for (const p of this.sparks) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 220 * dt; } this.sparks = this.sparks.filter(p => p.t < 0.5); }
  camX() { const x = this.phase === 'intro' || (this.phase === 'stalk' && this.front() < this.m.x - 200) ? this.m.x - 90 : this.car.x - 70; return Math.round(Math.max(0, Math.min(this.sc.w - 256, x))); }
  draw(gfx) {
    const g = this.g, c = gfx.ctx, A = g.assets, sc = this.sc, car = this.car, m = this.m;
    c.fillStyle = '#000'; c.fillRect(0, 0, 256, 240);
    const sx = this.camX() + (this.shake > 0 ? Math.round(Math.sin(this.t * 90) * 2) : 0);
    c.save(); c.translate(-sx, 0);
    A.draw(c, 'alley', 0, 0, 0);
    if (!m.gone) {
      const id = 'moochie', f = m.state === 'walk' || m.state === 'run' ? A.animFrame(id, 'walk', m.anim * (m.state === 'run' ? 1.8 : 1)) : A.animFrame(id, 'idle', m.anim * 3);
      const crouch = m.x > sc.bayX0 - 4;   // under the dock he has to stoop
      c.save(); c.translate(Math.round(m.x), sc.walkY); if (crouch) c.scale(1, 0.72);
      A.draw(c, id, f, 0, 0, { flip: m.face < 0 }); c.restore();
    }
    const cf = g.cond.garageFrame(), jx = g.cond.regenActive ? Math.floor(this.t * 30) % 2 : 0, x = Math.round(car.x) + jx;   // car.x is mid-car, the sheet's origin
    const under = this.cabin() > sc.bayX0 - 6;
    c.save();
    if (under) { c.beginPath(); c.rect(sx - 10, 0, sc.bayX0 - 6 - sx + 10, 240); c.rect(sc.bayX0 - 6, sc.lintelY, 600, 240); c.clip(); }  // the slab shears the roof off
    A.draw(c, cf.sheet, cf.frame, x, sc.groundY);
    const lit = this.lamps > 0 && (this.lamps > 0.3 || Math.floor(this.t * 16) % 2);
    if (lit) A.draw(c, 'christine_garage_lights', 0, x, sc.groundY);
    c.restore();
    if (lit && this.phase !== 'away') this.beam(c, x + 60, sc.groundY - 16, this.phase === 'squeeze' || this.phase === 'cut' ? sc.deadEnd : x + 230);
    if (this.phase === 'away' || (this.phase === 'heal' && lit)) this.beam(c, x - 62, sc.groundY - 14, x - 200, true);
    A.draw(c, 'alley_fg', 0, 0, 0);
    for (const p of this.sparks) { c.fillStyle = p.glass ? (p.t < 0.12 ? '#e6f4ff' : '#8ab0d0') : p.t < 0.1 ? '#fff3c2' : '#d0913a'; c.fillRect(Math.round(p.x), Math.round(p.y), p.glass ? 2 : 1, 1); }
    c.restore();
    if (this.phase === 'squeeze' || this.phase === 'heal') drawPossessionFX(gfx, this.t, this.phase === 'heal' ? 0.25 + this.letter * 0.4 : 0.35);
    const lb = Math.round(this.letter * 22);
    if (lb) { c.fillStyle = '#07080f'; c.fillRect(0, 0, 256, lb); c.fillRect(0, 240 - lb, 256, lb); }
    if (this.letter > 0.6) gfx.text(A.get('christine_regeneration').frame_labels[g.cond.rebuildFrame()].toUpperCase(), 248, 6, '#e35042', { align: 'right' });
    if (this.white > 0) c.drawImage(fadeLayer(this.white > 0.9 ? 16 : Math.round(this.white / 0.9 * 16), this.white > 0.9 ? '#fff7d6' : '#000'), 0, 0);
    if (!g.dialogue.open && this.letter < 0.3) this.drawList(gfx);
    g.dialogue.draw(gfx);
    if (this.prompt && !g.dialogue.open && this.phase !== 'cut') { const w = K(this.prompt).length * 6 + 12; gfx.frame(128 - w / 2, 214, w, 18); gfx.text(this.prompt, 128, 219, '#f3c66e', { align: 'center' }); }
    if (this.leaving) c.drawImage(fadeLayer(Math.min(16, Math.round(this.leaving * 18))), 0, 0);
  }
  // headlight throw across the wet street
  beam(c, x0, y, x1, back = false) {
    const dir = Math.sign(x1 - x0), len = Math.abs(x1 - x0);
    for (let i = 0; i < len; i++) { const x = x0 + i * dir, k = i / len, sp = 2 + k * (back ? 10 : 22);
      for (let yy = Math.floor(y - sp * 0.4); yy < y + sp; yy++) if (((x * 7 + yy * 13) & 15) / 16 < (1 - k) * (back ? 0.25 : 0.5)) { c.fillStyle = back ? '#6d1425' : k < 0.25 ? '#fff7d6' : '#d8d0a8'; c.fillRect(x, yy, 1, 1); } }
  }
  // the list she made in Chapter 5, struck off as she goes
  drawList(gfx) {
    const gang = this.g.assets.data.chapter5.gang, struck = this.g.ch6?.killed || (this.m.gone ? ['moochie'] : []);
    gfx.text('HER LIST', 8, 8, '#e35042', { shadow: null });
    gang.forEach((p, i) => {
      const y = 18 + i * 9, s = struck.includes(p.id);
      gfx.text(p.name, 8, y, s ? '#5a2a2a' : '#c8b8b0', { shadow: null });
      if (s) { gfx.ctx.fillStyle = '#e35042'; gfx.ctx.fillRect(7, y + 3, p.name.length * 6 + 1, 1); }
    });
  }
}
