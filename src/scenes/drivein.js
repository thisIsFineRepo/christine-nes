// Chapter 4, "Under the Drive-In Lights". One rainy night from two sides of the glass.
//   cabin    from the back seat: Arnie and Leigh talk; one reply is the player's (Arnie's).
//   alone    Leigh alone. The dash glows green with no key in it, the radio won't turn off, and she
//            chokes. The player is Leigh: LEFT/RIGHT picks a door, A pulls its lock knob up, B pounds
//            the glass. Every knob slams back down; then the pad goes too ("THE LOCKS ARE HERS").
//   outside  the lot. The player is Arnie, running back from the snack bar through the rain. The handle
//            won't give; the only thing that works is asking her (UP). A man from the next row does the rest,
//            off-screen, behind a card. Nothing is shown.
//   after    the three of them in the rain; her dash goes dark; the lamps flick once at the last line.
import { fadeLayer, bayer } from '../engine/gfx.js';
import { drawPad, drawPossessionFX } from '../ui/possession.js';
import { K } from '../engine/input.js';

const GLOW = '#7ae0a0';

export class DriveInScene {
  constructor(game) { this.g = game; }
  enter() {
    const g = this.g, A = g.assets;
    this.C = A.data.chapter4; this.CB = A.get('cabin').scene; this.L = A.get('drivein_lot').scene; this.s = g.ch4;
    this.t = 0; this.pt = 0; this.fade = 1; this.shake = 0; this.glow = 0; this.breath = 1; this.radioOn = false;
    this.knobs = [{ up: 0 }, { up: 0 }]; this.sel = 1; this.pulls = 0; this.leighPose = 1; this.pound = 0;
    this.pos = null; this.prompt = ''; this.lampFlick = 0; this.out = null;
    this.drops = [...Array(70)].map(() => this.newDrop(true));
    this.glass = [...Array(46)].map(() => ({ x: 14 + Math.random() * 228, y: 18 + Math.random() * 104, v: Math.random() < 0.3 ? 6 + Math.random() * 14 : 0 }));
    g.input.unlock(); g.audio.stopMusic();
    this.phase = this.s.beat === 'cabin' || this.s.beat === 'card' ? 'cabin' : this.s.beat;
    this.begin(this.phase);
  }
  exit() { this.g.dialogue.top = false; this.g.input.unlock(); this.g.audio.rain(0); this.g.audio.stopMusic(); }
  newDrop(any) { return { x: Math.random() * 272, y: any ? Math.random() * 240 : -6, z: 0.4 + Math.random() * 0.8 }; }
  say(key, then) { this.g.dialogue.say(key, { variant: 'late', onDone: then }); }

  begin(phase) {
    const g = this.g, s = this.s, C = this.C;
    g.dialogue.top = phase === 'outside' || phase === 'after';
    this.phase = phase; this.pt = 0; this.prompt = ''; this.sub = ''; this.out = null;
    if (phase === 'cabin') {
      s.go('cabin'); this.arnieIn = true; g.audio.rain(1, true);
      this.after(1.2, () => this.g.dialogue.say('ch4_talk', { variant: 'late', choice: C.reply_choice, onDone: i => {
        s.reply = i; s.save();
        if (i === 0) { this.radioOn = true; g.audio.static(0.4); g.audio.play('radio'); }
        this.say(i === 0 ? 'ch4_reply_0' : 'ch4_reply_1', () => this.say('ch4_leave', () => {
          this.arnieIn = false; g.audio.sfx('door'); this.after(1.4, () => this.begin('alone'));
        }));
      } }));
    } else if (phase === 'alone') {
      s.go('alone'); this.arnieIn = false; g.audio.rain(1, true); this.sub = 'glow';
      this.after(0.8, () => { this.glowTo = 1; g.audio.sfx('mend_start'); });
      this.after(2.4, () => this.say('ch4_alone', () => {
        if (!this.radioOn) { this.radioOn = true; g.audio.static(0.4); g.audio.play('radio'); }
        this.sub = 'radio'; this.prompt = '{A}: TURN OFF THE RADIO';
      }));
    } else if (phase === 'outside') {
      s.go('outside'); g.audio.rain(1, false); g.audio.stopMusic();
      this.glow = 1; this.breath = Math.min(this.breath, 0.55);
      this.arnie = { x: C.lot.start_x, face: -1, walking: false, anim: 0 };
      this.sub = 'run'; this.prompt = 'HOLD LEFT: RUN TO HER';
    } else if (phase === 'after') {
      s.go('after'); g.audio.rain(0.6, false); g.audio.stopMusic(); this.glow = 0; this.glowTo = 0;
      this.arnie = { x: 132, face: 1, walking: false, anim: 0 };
      this.after(1.2, () => this.say('ch4_after', () => { this.lampFlick = 0.3; g.audio.sfx('lamps'); this.after(2.2, () => this.finish()); }));
    }
  }
  // a tiny timeline: callbacks fire after n seconds of this phase
  after(sec, fn) { (this.timers ||= []).push({ at: this.t + sec, fn }); }
  finish() {
    const g = this.g, s = this.s; s.done = true; s.go('end');
    g.card = { lines: this.C.end_card, portrait: 'arnie_transformed_portrait', hold: 9, next: () => g.startCh5(false) };
    g.go('card');
  }

  update(dt, input) {
    const g = this.g, D = g.dialogue;
    this.t += dt; this.pt += dt;
    this.fade = Math.max(0, this.fade - dt * 1.2); this.shake = Math.max(0, this.shake - dt); this.pound = Math.max(0, this.pound - dt);
    this.lampFlick = Math.max(0, this.lampFlick - dt);
    if (this.glowTo !== undefined) this.glow += Math.sign(this.glowTo - this.glow) * Math.min(Math.abs(this.glowTo - this.glow), dt * (this.glowTo > this.glow ? 1.2 : 0.8));
    for (const k of this.knobs) if (k.up > 0) { k.up -= dt; if (k.up <= 0) { g.audio.sfx('lock'); this.shake = 0.12; } }
    for (const d of this.drops) { d.y += (170 + d.z * 120) * dt; d.x -= (24 + d.z * 16) * dt; if (d.y > 240 || d.x < -4) Object.assign(d, this.newDrop(false)); }
    for (const d of this.glass) if (d.v) { d.y += d.v * dt; if (d.y > 122) { d.y = 18; d.x = 14 + Math.random() * 228; } }
    const due = (this.timers || []).filter(x => x.at <= this.t); this.timers = (this.timers || []).filter(x => x.at > this.t); due.forEach(x => x.fn());
    if (this.out) { this.out.t += dt; if (this.out.t > 1.4 && !this.out.done) { this.out.done = true; this.out.fn(); } return; }
    if (input.pressed('start') && !input.locked && !D.open) { g.go('title'); return; }
    // her breath, once she's choking: drains, never quite to nothing (no game over; the scene carries on)
    if (this.choking) { const B = this.C.breath; this.breath = Math.max(B.floor, this.breath - dt * (this.phase === 'alone' ? B.drain_inside : B.drain_outside)); if (Math.floor(this.t * 1.6) !== Math.floor((this.t - dt) * 1.6)) g.audio.sfx(Math.random() < 0.5 ? 'cough' : 'gasp'); }
    if (this.choking && Math.floor(this.t / (0.3 + this.breath * 0.6)) !== Math.floor((this.t - dt) / (0.3 + this.breath * 0.6))) g.audio.sfx('heart');
    if (D.open) { D.update(dt, input); return; }
    if (this.phase === 'alone') this.updateAlone(dt, input);
    else if (this.phase === 'outside') this.updateOutside(dt, input);
  }

  updateAlone(dt, input) {
    const g = this.g, L = this.C.locks;
    if (this.sub === 'radio' && input.pressed('a')) {
      this.sub = 'wait'; this.prompt = ''; g.audio.sfx('denied'); g.audio.sfx('mend_done');
      this.say('ch4_radio', () => this.after(0.6, () => this.say('ch4_bite', () => this.after(1.0, () => {
        this.choking = true; this.leighPose = 2; g.audio.sfx('gasp'); this.shake = 0.3;
        this.say('ch4_choke', () => { this.sub = 'locks'; this.lockT = 0; this.prompt = 'LEFT/RIGHT DOOR  {A} LOCK  {B} GLASS'; });
      }))));
      return;
    }
    if (this.sub === 'locks') {
      this.lockT += dt;
      if (input.pressed('left')) { this.sel = 0; g.audio.sfx('blip'); }
      if (input.pressed('right')) { this.sel = 1; g.audio.sfx('blip'); }
      if (input.pressed('a')) this.pullKnob();
      if (input.pressed('b')) this.poundGlass();
      if (this.pulls >= L.pulls_before_seize || this.lockT > L.seize_after) this.seize();
    } else if (this.sub === 'seized') {
      // the script keeps pulling the same knob; it doesn't come up any more
      if (input.pressed('a')) { g.audio.sfx('handle'); this.shake = 0.08; }
      if (this.pos.t > L.seize_hold && !this.out) this.out = { t: 0, fn: () => { this.pos = null; g.input.unlock(); this.fade = 1; this.begin('outside'); } };
    }
    if (this.pos) this.pos.t += dt;
  }
  pullKnob() {
    const k = this.knobs[this.sel]; if (k.up > 0) return;
    k.up = 0.28; this.pulls++; this.g.audio.sfx('unlock'); this.leighPose = 2;
  }
  poundGlass() { this.pound = 0.25; this.leighPose = 3; this.shake = 0.1; this.g.audio.sfx('thump'); }
  seize() {
    const g = this.g; this.sub = 'seized'; this.prompt = ''; this.pos = { t: 0 };
    g.audio.sfx('seize'); g.audio.sfx('lock'); this.knobs.forEach(k => (k.up = 0));
    let n = 0; g.input.lock(() => ({ a: (++n % 24) < 3 })); g.input.apply();
  }

  updateOutside(dt, input) {
    const g = this.g, a = this.arnie, C = this.C.lot;
    a.anim += dt * 1000; a.walking = false;
    if (this.sub === 'run') {
      if (input.held('left')) { a.x = Math.max(C.door_x, a.x - C.run * dt); a.walking = true; a.face = -1; }
      else if (input.held('right')) { a.x = Math.min(C.start_x, a.x + C.run * 0.6 * dt); a.walking = true; a.face = 1; }
      if (a.x <= C.door_x + 0.5) { this.sub = 'door'; this.prompt = '{A}: OPEN THE DOOR'; }
    } else if (this.sub === 'door' || this.sub === 'ask') {
      if (input.pressed('a')) {
        g.audio.sfx('handle'); this.shake = 0.12; this.s.tugs++; this.s.save();
        if (this.s.tugs === 1) return this.say('ch4_door');
        if (this.s.tugs === C.tugs_before_hint) return this.say('ch4_hint', () => { this.sub = 'ask'; this.prompt = '{A}: OPEN THE DOOR   UP: ASK HER'; });
      }
      if (this.sub === 'ask' && input.pressed('up')) {
        this.sub = 'plead'; this.prompt = '';
        this.say('ch4_plead', () => {
          this.glowTo = 0; g.audio.sfx('mend_stop');
          this.after(1.3, () => { g.audio.sfx('unlock'); this.unlocked = true; this.choking = false; });
          this.after(1.9, () => { this.patron = { x: -16 }; this.say('ch4_patron'); });
        });
      }
    }
    if (this.patron) {
      this.patron.x = Math.min(C.door_x - 18, this.patron.x + 90 * dt);
      if (this.patron.x >= C.door_x - 18 && !this.out && !g.dialogue.open) this.out = { t: 0, fn: () => {
        g.card = { lines: this.C.rescue_card, hold: 4, next: () => { this.g.ch4.go('after'); this.g.go('drivein'); } };
        g.go('card');
      } };
    }
  }

  // ---------------- drawing ----------------
  draw(gfx) {
    const g = this.g, c = gfx.ctx;
    const sx = this.shake > 0 ? Math.round(Math.sin(this.t * 90) * 2) : 0;
    c.save(); c.translate(sx, 0);
    if (this.phase === 'cabin' || this.phase === 'alone') this.drawCabin(gfx); else this.drawLot(gfx);
    c.restore();
    if (this.pos) { drawPossessionFX(gfx, this.pos.t, Math.min(0.75, this.pos.t / 1.2)); drawPad(gfx, this.g.input, 6, 6, this.pos.t, 'THE LOCKS ARE HERS'); }
    if (this.choking) this.drawBreath(gfx);
    if (this.prompt && !this.g.dialogue.open) { const w = K(this.prompt).length * 6 + 12; gfx.frame(128 - w / 2, 216, w, 18); gfx.text(this.prompt, 128, 221, '#f3c66e', { align: 'center' }); }
    g.dialogue.draw(gfx);
    if (this.out) c.drawImage(fadeLayer(Math.min(16, Math.round(this.out.t / 1.2 * 16))), 0, 0);
    if (this.fade > 0) c.drawImage(fadeLayer(Math.round(this.fade * 16)), 0, 0);
  }
  drawBreath(gfx) {
    const c = gfx.ctx, x = 172, y = this.g.dialogue.open && this.g.dialogue.top ? 74 : 30, w = 76;
    gfx.text('LEIGH', x, y, '#e8bfb4');
    c.fillStyle = '#14161c'; c.fillRect(x + 34, y, w - 34, 7);
    const n = Math.round((w - 36) * this.breath), low = this.breath < 0.35 && Math.floor(this.t * 6) % 2;
    c.fillStyle = low ? '#fff7d6' : this.breath < 0.35 ? '#e35042' : '#7ac0e0'; c.fillRect(x + 35, y + 1, n, 5);
  }
  // the film on the screen: grey shapes, a slow cut every few seconds, projector flicker
  drawFilm(c, x, y, w, h) {
    const shot = Math.floor(this.t / 3.2) % 4, fl = Math.floor(this.t * 18) % 7 === 0;
    c.fillStyle = fl ? '#d8d6cc' : '#b4b2a8'; c.fillRect(x, y, w, h);
    c.fillStyle = '#6a6c70';
    if (shot === 0) { c.fillRect(x, y + h * 0.62, w, h * 0.38); c.fillRect(x + w * 0.3, y + h * 0.3, w * 0.08, h * 0.32); c.fillRect(x + w * 0.6, y + h * 0.34, w * 0.07, h * 0.28); }
    else if (shot === 1) { c.beginPath(); c.ellipse(x + w * 0.5, y + h * 0.6, w * 0.18, h * 0.42, 0, 0, Math.PI * 2); c.fill(); }
    else if (shot === 2) { c.fillRect(x, y + h * 0.7, w, h * 0.3); for (let i = 0; i < 5; i++) c.fillRect(x + w * (0.1 + i * 0.18), y + h * 0.45, w * 0.1, h * 0.25); }
    else { c.fillStyle = '#4a4c50'; c.fillRect(x + w * 0.2, y + h * 0.2, w * 0.25, h * 0.8); c.fillRect(x + w * 0.55, y + h * 0.25, w * 0.25, h * 0.75); }
  }
  drawCabin(gfx) {
    const g = this.g, c = gfx.ctx, A = g.assets, CB = this.CB;
    c.drawImage(A.img('cabin'), 0, 0);
    const [fx, fy, fw, fh] = CB.screen; this.drawFilm(c, fx, fy, fw, fh);
    // rain on the glass: beads that sit, and runners that slide down
    for (const d of this.glass) { c.fillStyle = d.v ? '#8592a8' : '#4a5068'; c.fillRect(Math.round(d.x), Math.round(d.y), 1, d.v ? 2 : 1); if (d.v) { c.fillStyle = '#2a3048'; c.fillRect(Math.round(d.x), Math.round(d.y) - 3, 1, 3); } }
    // the glow, stepped like an NES palette fade rather than blended smoothly
    const gl = Math.round(this.glow * 4) / 4 * (0.85 + 0.15 * Math.sin(this.t * 7));
    if (gl > 0) { c.globalAlpha = Math.min(1, gl); c.drawImage(A.img('cabin_glow'), 0, 0); c.globalAlpha = 1; }
    if (this.arnieIn) A.draw(c, 'cabin_people', 0, CB.arnieX, CB.peopleY);
    const pose = this.pound > 0 ? 3 : this.choking ? (Math.floor(this.t * 5) % 3 === 0 ? 3 : 2) : 1;
    A.draw(c, 'cabin_people', this.sub === 'locks' && this.pound <= 0 ? 2 : pose, CB.leighX + (this.choking ? Math.round(Math.sin(this.t * 13)) : 0), CB.peopleY);
    c.drawImage(A.img('cabin_seat'), 0, 0);
    // lock knobs on the door sills: chrome posts, up or down
    CB.knobs.forEach(([kx, ky], i) => {
      const k = this.knobs[i], h = k.up > 0 ? 6 : 1, hi = this.sub === 'locks' && this.sel === i;
      c.fillStyle = '#3a3e48'; c.fillRect(kx - 2, ky + 1, 5, 2);
      c.fillStyle = hi ? '#fff7d6' : '#c8c6bc'; c.fillRect(kx - 1, ky - h, 3, h + 1);
      c.fillStyle = '#efede4'; c.fillRect(kx - 1, ky - h, 3, 1);
      if (hi && Math.floor(this.t * 4) % 2) { c.fillStyle = '#f3c66e'; c.fillRect(kx - 1, ky - h - 5, 3, 1); c.fillRect(kx, ky - h - 4, 1, 2); }
    });
  }
  // green light on the inside of the glass and the headliner's edge
  glowSpill(c, k) {
    c.fillStyle = GLOW;
    for (let y = 104; y < 124; y += 1) for (let x = 40; x < 216; x += 1) if (bayer(x, y) < k * 0.12 * ((y - 104) / 20)) c.fillRect(x, y, 1, 1);
  }
  // which pixels of the pristine side view are window glass (cool, dark blues): where her dash light shows
  glassMask() {
    if (this._mask) return this._mask;
    const A = this.g.assets, img = A.img('christine_garage'), cv = document.createElement('canvas'); cv.width = 128; cv.height = 64;
    const x2 = cv.getContext('2d'); x2.drawImage(img, 2 * 128 % img.width, Math.floor(2 * 128 / img.width) * 64, 128, 64, 0, 0, 128, 64);
    const d = x2.getImageData(0, 0, 128, 64).data, out = [];
    for (let y = 0; y < 40; y++) for (let x = 0; x < 128; x++) { const i = (y * 128 + x) * 4; if (d[i + 3] > 200 && d[i + 2] > d[i] + 12 && d[i + 2] > d[i + 1] && d[i + 2] < 170 && d[i] < 110) out.push([x, y]); }
    return (this._mask = out);
  }
  drawLot(gfx) {
    const g = this.g, c = gfx.ctx, A = g.assets, L = this.L;
    c.drawImage(A.img('drivein_lot'), 0, 0);
    const [fx, fy, fw, fh] = L.screen; this.drawFilm(c, fx, fy, fw, fh);
    // Christine in her space; her cabin lit green from inside
    const cx = L.carX, cy = 200;
    const lamps = this.phase === 'after' && this.lampFlick > 0;
    A.draw(c, 'christine_garage', 2, cx, cy);
    if (lamps) {
      A.draw(c, 'christine_garage_lights', 0, cx, cy);
      // the beams thrown across the wet lot toward the two of them, through the rain
      for (let x = cx + 60; x < 256; x++) { const k = (x - cx - 60) / (196 - cx), sp = 2 + k * 30;
        for (let y = Math.floor(cy - 16 - sp * 0.4); y < cy - 16 + sp; y++) if (bayer(x, y) < (1 - k) * 0.5) { c.fillStyle = k < 0.3 ? '#fff7d6' : '#d8d0a8'; c.fillRect(x, y, 1, 1); } }
    }
    const gl = Math.round(this.glow * 4) / 4;
    if (gl > 0) { c.fillStyle = GLOW; for (const [x, y] of this.glassMask()) if (bayer(x, y) < gl * 0.6) c.fillRect(cx - 64 + x, cy - 55 + y, 1, 1); }
    if (this.phase === 'outside' && this.choking) { c.fillStyle = '#3e1e14'; const lx = cx - 2 + (Math.floor(this.t * 5) % 3 === 0 ? 1 : 0); c.fillRect(lx, cy - 31, 6, 6); c.fillRect(lx + 1, cy - 32, 4, 1); } // her head, bowed, in the glass
    if (this.phase === 'after') {
      A.draw(c, 'leigh', A.animFrame('leigh', 'idle', this.t * 1000), 176, L.walkY, { flip: true });
      A.draw(c, 'patron', A.animFrame('patron', 'walk', this.t * 1000), Math.round(214 + this.pt * 16), L.walkY);
    }
    if (this.patron && this.phase === 'outside') A.draw(c, 'patron', A.animFrame('patron', this.patron.x < this.C.lot.door_x - 18 ? 'walk' : 'interact', this.t * 1000), Math.round(this.patron.x), L.walkY);
    if (this.arnie) {
      const a = this.arnie, anim = this.sub === 'door' || this.sub === 'ask' ? (this.shake > 0 ? 'interact' : 'idle') : a.walking ? 'walk' : 'idle';
      A.draw(c, 'arnie_transformed', A.animFrame('arnie_transformed', anim, a.anim), Math.round(a.x), L.walkY, { flip: a.face < 0 });
    }
    // rain over everything, streaks catching the projector light near the beam
    for (const d of this.drops) { c.fillStyle = d.z > 0.9 ? '#8a9ab0' : '#4a5468'; const rx = Math.round(d.x), ry = Math.round(d.y); c.fillRect(rx, ry, 1, 1); c.fillRect(rx + 1, ry - 3, 1, 3); }
  }
}
