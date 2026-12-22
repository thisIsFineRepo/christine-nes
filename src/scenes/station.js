// Chapter 6, "Night Vengeance": the service station. Buddy Repperton, Richie Trelawney and Don Vandenberg were here
// after closing when she came back, whole, with nobody at the wheel. Nothing is shown: every death is a white cut.
//   intro   she rolls onto the dark forecourt and stops. They see her. Her lamps come on. They split up: Vandenberg locks
//           himself in the office, Richie pulls the bay door down, Buddy gets behind the pump island.
//   hunt    you drive her: LEFT/RIGHT (she turns round when stopped), A flares the lamps. Line up on the office window
//           or the bay door and press UP to go in.
//   pov     the view from inside: his. Hold GAS to rev her and she creeps closer; at full she comes through. Leave it
//           long enough and she does it without you.
//   out     a white cut. She backs out of the hole wrecked. Buddy comes out from the pumps with a tire iron; flare the
//           lamps or drive at him and he runs. Hold SELECT, stopped, and she rebuilds herself. She is too broken to go
//           through a wall again until she has.
//   burn    the second one takes the station with it. She rolls out of the fire burning and goes after Buddy:
//           the burning chase (drive scene), then Buddy's road (vengeance scene).
import { fadeLayer, bayer } from '../engine/gfx.js';
import { K, LABELS } from '../engine/input.js';
import { drawPossessionFX, drawPad } from '../ui/possession.js';

const SIZES = [0.55, 0.75, 1.0, 1.35, 1.8];

export class StationScene {
  constructor(game) { this.g = game; }
  enter() {
    const g = this.g; this.sc = g.assets.get('station').scene; this.C = g.assets.data.chapter6.forecourt;
    const killed = g.ch6?.killed || [];
    this.t = 0; this.pt = 0; this.timers = []; this.sparks = []; this.white = 0; this.shake = 0; this.leaving = 0; this.letter = 0; this.shout = null;
    this.car = { x: this.C.start_x, v: 0, face: 1, turn: 0 }; this.lamps = 0; this.prompt = null; this.cam = null;
    this.done = { office: killed.includes('vandenberg'), bay: killed.includes('richie') };
    const resumed = this.done.office || this.done.bay;
    this.people = {
      buddy: { id: 'buddy', x: 230, face: -1, state: 'stand', anim: 0, cower: 0, bashT: 0 },
      vandenberg: { id: 'vandenberg', x: 252, face: -1, state: this.done.office ? 'gone' : 'stand', anim: 0 },
      richie: { id: 'richie', x: 276, face: -1, state: this.done.bay ? 'gone' : 'stand', anim: 0 },
    };
    this.bayDoor = this.done.bay ? 1 : 0;
    g.cond.set(resumed ? this.C.ram_damage * 0.5 : 0); g.cond.charge = 1; g.input.unlock(); g.audio.stopMusic(); g.audio.rain?.(0, false);
    if (resumed) { this.car.x = 300; this.hideAll(true); this.go('hunt'); this.buddyOut = true; }
    else this.go('intro');
  }
  exit() { this.g.audio.engine(false); this.g.input.unlock(); }
  after(sec, fn) { this.timers.push({ at: this.t + sec, fn }); }
  say(key, then) { this.g.dialogue.say(key, { variant: 'late', onDone: then }); }
  go(p) { this.phase = p; this.pt = 0; }
  yell(who, text, secs = 2.2) { this.shout = { who, text, t: secs }; }
  front() { return this.car.x + this.car.face * 61; }
  targets() { return [['office', this.sc.officeX], ['bay', this.sc.bayX]].filter(([k]) => !this.done[k]); }
  linedUp() { return this.targets().find(([, x]) => Math.abs(this.car.x - x) < this.C.line_up)?.[0] || null; }
  hideAll(now) {
    const P = this.people;
    if (now) { if (P.vandenberg.state !== 'gone') P.vandenberg.state = 'inside'; if (P.richie.state !== 'gone') { P.richie.state = 'inside'; this.bayDoor = 1; } P.buddy.state = 'hide'; P.buddy.x = this.sc.pumpsX; return; }
    if (P.vandenberg.state === 'stand') P.vandenberg.state = 'toOffice';
    if (P.richie.state === 'stand') P.richie.state = 'toBay';
    P.buddy.state = 'toPumps';
  }

  update(dt, input) {
    const g = this.g, D = g.dialogue, A = g.audio, C = this.C, car = this.car;
    if (D.open) { D.update(dt, input); return; }
    this.t += dt; this.pt += dt; this.dt = dt;
    for (const tm of this.timers.splice(0)) if (this.t >= tm.at) tm.fn(); else this.timers.push(tm);
    this.white = Math.max(0, this.white - dt); this.shake = Math.max(0, this.shake - dt); this.lamps = Math.max(0, this.lamps - dt);
    if (this.shout) { this.shout.t -= dt; if (this.shout.t <= 0) this.shout = null; }
    for (const p of this.sparks) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 220 * dt; } this.sparks = this.sparks.filter(p => p.t < 0.6);
    if (this.leaving) { this.leaving += dt; if (this.leaving > 1) this.next(); return; }
    this.updatePeople(dt);
    if (this.phase === 'intro') return this.updateIntro(dt);
    if (this.phase === 'hunt') return this.updateHunt(dt, input);
    if (this.phase === 'pov') return this.updatePov(dt, input);
    if (this.phase === 'out') { if (this.pt > 1.2) { this.go('hunt'); if (!this.buddyOut) { this.buddyOut = true; this.say('ch6_station_hurt'); } } return; }
    if (this.phase === 'burn') return this.updateBurn(dt);
  }
  updateIntro(dt) {
    const g = this.g, A = g.audio, C = this.C, car = this.car;
    if (car.x < C.stop_x) { car.x = Math.min(C.stop_x, car.x + Math.max(14, (C.stop_x - car.x) * 1.4) * dt); A.engine(true, 18, 0.25, 0); return; }
    if (this.pt < 0.1 || this.introSaid) return;
    this.introSaid = true; A.engine(true, 0, 0, 0);
    this.say('ch6_buddy_sees', () => {
      this.lamps = 2.4; A.sfx('lamps'); A.static(0.4); this.after(0.5, () => A.static(0));
      this.after(1.0, () => { A.sfx('roar', 0.8); this.say('ch6_station_scatter', () => { this.hideAll(false); A.sfx('heart'); this.after(2.4, () => this.go('hunt')); }); });
    });
  }
  updatePeople(dt) {
    const P = this.people, sc = this.sc, A = this.g.audio, C = this.C;
    for (const p of Object.values(P)) p.anim += dt * 1000;
    const walk = (p, x, speed) => { const dx = x - p.x; p.face = Math.sign(dx) || p.face; p.x += Math.sign(dx) * Math.min(Math.abs(dx), speed * dt); return Math.abs(dx) < 1; };
    const V = P.vandenberg, R = P.richie, B = P.buddy;
    if (V.state === 'toOffice' && walk(V, 245, 70)) { V.state = 'inside'; A.sfx('door'); }
    if (R.state === 'toBay' && walk(R, sc.bayX, 90)) { R.state = 'pulling'; A.sfx('creak'); }
    if (R.state === 'pulling') { this.bayDoor = Math.min(1, this.bayDoor + dt / 1.1); if (this.bayDoor >= 1) { R.state = 'inside'; A.sfx('thump'); } }
    if (B.state === 'toPumps' && walk(B, sc.pumpsX, 80)) B.state = 'hide';
    // Buddy, once she's been hurt: out from the pumps with a tire iron
    if (!this.buddyOut || this.phase !== 'hunt') return;
    const car = this.car, cond = this.g.cond;
    B.cower = Math.max(0, B.cower - dt);
    if (B.state === 'hide' && B.cower <= 0 && cond.damage > 0.08 && Math.abs(car.v) < 30) { B.state = 'come'; this.yell('buddy', "SHE'S HURT! GET HER!"); }
    if (B.state === 'come') {
      const side = car.x + (B.x > car.x ? 66 : -66);
      if (walk(B, side, C.buddy_walk)) { B.state = 'bash'; B.bashT = 0.3; }
    }
    if (B.state === 'bash') {
      B.face = Math.sign(car.x - B.x) || 1; B.x = car.x + (B.x > car.x ? 66 : -66);
      B.bashT -= dt;
      if (B.bashT <= 0) {
        B.bashT = C.buddy_bash; A.sfx('thump'); A.sfx('glass'); this.shake = 0.15;
        this.spark(car.x + (B.x > car.x ? 50 : -50), sc.groundY - 22, true, 4);
        cond.hit(B.x > car.x ? 'rear' : 'front', C.bash_damage);
      }
      if (cond.damage <= 0.02) { B.state = 'back'; this.yell('buddy', 'IT FIXED ITSELF... IT FIXED ITSELF!'); }
    }
    if (B.state === 'back' && walk(B, sc.pumpsX, 110)) { B.state = 'hide'; B.cower = C.buddy_scare; }
  }
  scareBuddy() { const B = this.people.buddy; if (B.state === 'come' || B.state === 'bash') { B.state = 'back'; this.g.audio.sfx('gasp'); this.yell('buddy', 'GET BACK! GET BACK!'); } }
  updateHunt(dt, input) {
    const g = this.g, A = g.audio, C = this.C, car = this.car, cond = g.cond, sc = this.sc;
    const want = (input.held('right') ? 1 : 0) - (input.held('left') ? 1 : 0);
    car.turn = Math.max(0, car.turn - dt);
    if (input.pressed('a')) { this.lamps = 1.8; A.sfx('lamps'); const B = this.people.buddy; if (Math.abs(B.x - this.front()) < 150 && Math.sign(B.x - car.x) === car.face) this.scareBuddy(); }
    // driving: the key is the way you want to go. Rolling the other way, it brakes; stopped, she swings round.
    const healing = cond.regenActive;
    if (!healing && want && car.turn <= 0) {
      if (Math.abs(car.v) < 2 && want !== car.face) { car.face = want; car.turn = 0.3; car.v = 0; A.sfx('skid', 0.8); this.spark(car.x, sc.groundY, false, 4); }
      else if (want === car.face) car.v = Math.min(C.max_speed * (1 - 0.45 * cond.damage), car.v + C.accel * dt);
      else car.v = Math.max(0, car.v - C.brake * dt);
    } else car.v = Math.max(0, car.v - C.friction * dt);
    car.x += car.face * car.v * dt;
    if (car.x < C.min_x || car.x > C.max_x) { car.x = Math.max(C.min_x, Math.min(C.max_x, car.x)); if (car.v > 60) { A.sfx('thump'); this.shake = 0.2; } car.v = 0; }
    A.engine(true, car.v, want === car.face ? 0.8 : 0.15, cond.damage);
    // driving at Buddy runs him off
    const B = this.people.buddy; if ((B.state === 'come' || B.state === 'bash') && car.v > 40 && Math.sign(B.x - car.x) === car.face && Math.abs(B.x - this.front()) < 40) this.scareBuddy();
    // rebuilding: stopped, hold SELECT
    if (!cond.regenActive && cond.charge < 0.5) cond.charge = 1;
    cond.update(dt, input.held('select'), car.v);
    this.letter += ((cond.regenActive ? 1 : 0) - this.letter) * Math.min(1, dt * 4);
    for (const e of cond.drain()) {
      if (e.type === 'regen_start') A.sfx('mend_start');
      if (e.type === 'regen_frame') { A.sfx('creak'); A.sfx('groan', e.frame); this.shake = 0.12; }
      if (e.type === 'regen_interrupt') A.sfx('mend_stop');
      if (e.type === 'regen_complete') { A.sfx('mend_done'); this.lamps = 2; A.sfx('lamps'); }
    }
    if (cond.regenActive && Math.random() < dt * 30) this.spark(car.x - 50 + Math.random() * 100, sc.groundY - 10 - Math.random() * 30, Math.random() < 0.4);
    // going in
    const at = this.linedUp(), broken = cond.damage > C.heal_needed;
    if (at && input.pressed('up') && !healing) {
      if (broken) { this.yell('none', 'TOO BROKEN TO GO THROUGH'); A.sfx('mend_stop'); }
      else { car.v = 0; this.pov = { at, rev: 0, wait: 0, auto: false, lunge: -1, padT: 0 }; this.go('pov'); A.sfx('skid', 1); this.white = 0; }
    }
    this.prompt = healing ? null : at ? (broken ? 'HOLD {SELECT}: HEAL HER FIRST' : 'UP: GO IN') : cond.damage > 0.02 ? 'HOLD {SELECT} (STOPPED): HEAL' : 'LEFT/RIGHT: DRIVE   {A}: LIGHTS';
  }
  updatePov(dt, input) {
    const g = this.g, A = g.audio, C = this.C, C6 = g.assets.data.chapter6, P = this.pov;
    this.prompt = null; P.padT = Math.max(0, P.padT - dt);
    if (P.lunge >= 0) {
      P.lunge += dt;
      if (P.lunge > C.lunge && !P.hit) {
        P.hit = true; A.engine(false); A.sfx('impact', 1); A.sfx('glass'); A.sfx('wreck');
        this.white = 1.5; this.burst();
        this.after(1.4, () => this.struck(P.at));
      }
      return;
    }
    P.wait += dt; const auto = P.wait > C6.rev_auto;
    if (input.held('up') || input.held('right') || (LABELS.mode === 'pad' && input.held('a')) || auto) P.rev = Math.min(1, P.rev + dt / C.rev_secs);
    else P.rev = Math.max(0, P.rev - dt * 0.5);
    if (auto && !P.auto) { P.auto = true; P.padT = 2.2; A.sfx('seize'); }
    A.engine(true, 20 + P.rev * 120, 0.4 + P.rev * 0.6, 0);
    if (Math.floor(P.wait * 3) !== Math.floor((P.wait - dt) * 3) && P.rev > 0.3) this.shake = 0.1;
    if (P.wait > 0.6 && !P.said) { P.said = true; const [who, text] = C.pov_lines[P.at]; this.yell(who, text, 3); }
    if (P.rev >= 1) { P.lunge = 0; A.sfx('roar', 1); A.sfx('horn'); }
    else this.prompt = 'HOLD {GAS}: REV HER';
  }
  struck(at) {
    const g = this.g, A = this.g.audio, C = this.C, car = this.car, sc = this.sc;
    this.done[at] = true; const who = at === 'office' ? 'vandenberg' : 'richie';
    this.people[who].state = 'gone'; g.ch6?.strike(who);
    if (this.done.office && this.done.bay) { this.people.buddy.state = 'flee'; this.burnX = car.x; this.go('burn'); A.sfx('ignite'); A.sfx('impact', 0.8); this.white = 0.6; g.cond.burning = true; return; }
    car.x = at === 'office' ? sc.officeX : sc.bayX; car.v = 0; car.face = at === 'office' ? 1 : -1;
    g.cond.set(C.ram_damage); this.lamps = 0; this.go('out'); this.shake = 0.4;
    for (let i = 0; i < 4; i++) this.spark(car.x - 40 + Math.random() * 80, sc.curbY + 4, true, 4);
    A.sfx('creak');
  }
  updateBurn(dt) {
    const g = this.g, A = g.audio, car = this.car, B = this.people.buddy;
    if (Math.random() < dt * 8) A.sfx('crackle');
    if (this.pt < 1.6) return;                                      // the fire takes the building
    if (this.pt < 1.7) this.once('roll', () => { A.sfx('roar', 1); A.sfx('ignite'); car.face = 1; });
    car.v = Math.min(90, car.v + 60 * dt); car.x += car.v * dt;
    B.face = 1; B.x += 84 * dt; B.state = 'flee';   // he breaks from the pumps as she comes out of the fire
    A.engine(true, car.v, 1, 0);
    if (this.pt > 6 && !this.leaving) this.leaving = 0.001;
  }
  once(k, fn) { this.fired ??= new Set(); if (!this.fired.has(k)) { this.fired.add(k); fn(); } }
  next() {
    const g = this.g, C = g.assets.data.chapter6;
    g.audio.engine(false); g.cond.burning = false; g.cond.set(0);
    g.driveDef = { banner: C.chase.banner, objective: C.chase.objective, goal: C.chase.goal, burning: true, dry: true, autoEnd: true,
      onDone: () => { g.driveDef = null; g.vengeancePhase = 'road'; g.go('vengeance'); } };
    g.go('drive');
  }
  burst() { const at = this.pov.at; for (let i = 0; i < 40; i++) this.sparks.push({ x: 128 + (Math.random() - 0.5) * 120, y: (at === 'office' ? 110 : 120) + (Math.random() - 0.5) * 60, vx: (Math.random() - 0.5) * 300, vy: -Math.random() * 160 + 40, t: 0, glass: at === 'office', pov: true }); }
  spark(x, y, glass, n = 3) { for (let i = 0; i < n; i++) this.sparks.push({ x, y, vx: (Math.random() - 0.5) * 120, vy: -Math.random() * 90, t: 0, glass }); }
  camX() {
    const x = this.phase === 'intro' ? 60 : this.car.x - 128 + this.car.face * 30;
    const tx = Math.max(0, Math.min(this.sc.w - 256, x));
    if (this.cam == null) this.cam = tx; else this.cam += (tx - this.cam) * Math.min(1, (this.dt || 1 / 60) * 4);
    return Math.round(this.cam);
  }

  // ---------- drawing ----------
  draw(gfx) {
    const g = this.g, c = gfx.ctx;
    c.fillStyle = '#000'; c.fillRect(0, 0, 256, 240);
    if (this.phase === 'pov') this.drawPov(gfx); else this.drawForecourt(gfx);
    if (this.white > 0) c.drawImage(fadeLayer(this.white > 0.9 ? 16 : Math.round(this.white / 0.9 * 16), this.white > 0.9 ? '#fff7d6' : '#000'), 0, 0);
    if (this.phase !== 'pov' && !g.dialogue.open && this.letter < 0.3 && this.phase !== 'intro') this.drawList(gfx);
    g.dialogue.draw(gfx);
    if (this.shout && !g.dialogue.open) {
      const w = Math.min(244, this.shout.text.length * 6 + 12), y = this.phase === 'pov' ? 200 : 62;
      gfx.frame(128 - w / 2, y, w, 18); gfx.text(this.shout.text, 128, y + 5, this.shout.who === 'none' ? '#c8b8b0' : '#f3e6d6', { align: 'center' });
    }
    if (this.prompt && !g.dialogue.open && !this.shout) { const w = K(this.prompt).length * 6 + 12, y = this.phase === 'pov' ? 200 : 214; gfx.frame(128 - w / 2, y, w, 18); gfx.text(this.prompt, 128, y + 5, '#f3c66e', { align: 'center' }); }
    if (this.phase === 'pov' && this.pov.lunge < 0) { c.fillStyle = '#1b0a0e'; c.fillRect(88, 222, 80, 5); c.fillStyle = this.pov.rev > 0.85 ? '#e35042' : '#f3c66e'; c.fillRect(89, 223, Math.round(78 * this.pov.rev), 3); }
    if (this.phase === 'pov' && this.pov.padT > 0) drawPad(gfx, g.input, 6, 6, this.t, "SHE DOESN'T NEED YOU");
    if (this.leaving) c.drawImage(fadeLayer(Math.min(16, Math.round(this.leaving * 18))), 0, 0);
    if (this.t < 0.5) c.drawImage(fadeLayer(Math.round((1 - this.t / 0.5) * 16)), 0, 0);
  }
  drawForecourt(gfx) {
    const g = this.g, c = gfx.ctx, A = g.assets, sc = this.sc, car = this.car, P = this.people;
    const sx = this.camX() + (this.shake > 0 ? Math.round(Math.sin(this.t * 90) * 2) : 0);
    c.save(); c.translate(-sx, 0);
    A.draw(c, 'station', 0, 0, 0);
    this.drawOffice(c); this.drawBayDoor(c);
    // Buddy behind the pump island: only his head shows
    const B = P.buddy, drawP = (p, y = sc.walkY) => { const moving = ['toOffice', 'toBay', 'toPumps', 'come', 'back', 'flee'].includes(p.state); A.draw(c, p.id, A.animFrame(p.id, moving ? 'walk' : p.state === 'bash' ? 'interact' : 'idle', p.anim * (moving ? 1.6 : 1)), Math.round(p.x), y, { flip: p.face < 0 }); };
    if (B.state === 'hide') { c.save(); c.beginPath(); c.rect(0, 0, 600, 170); c.clip(); drawP(B, 186 - (B.cower > 0 ? 4 : 0) + (Math.floor(this.t * 2) % 3 === 0 ? 1 : 0)); c.restore(); }
    for (const p of [P.vandenberg, P.richie]) if (['stand', 'toOffice', 'toBay', 'pulling'].includes(p.state)) drawP(p);
    if (B.state !== 'hide' && B.state !== 'gone') drawP(B);
    // her
    const lit = this.lamps > 0 && (this.lamps > 0.3 || Math.floor(this.t * 16) % 2), flip = car.face < 0;
    if (this.phase === 'burn') this.drawFire(c);
    if (this.phase !== 'burn' || this.pt > 1.6) {
      const cf = g.cond.garageFrame(), jx = g.cond.regenActive ? Math.floor(this.t * 30) % 2 : 0, x = Math.round(car.x) + jx;
      const f = cf.anim ? A.animFrame(cf.sheet, cf.anim, this.t * 1000) : cf.frame;
      A.draw(c, cf.sheet, f, x, sc.groundY, { flip });
      if (lit && !g.cond.burning) { A.draw(c, 'christine_garage_lights', 0, x, sc.groundY, { flip }); this.beam(c, x + car.face * 60, sc.groundY - 16, x + car.face * 230); }
    }
    for (const p of this.sparks) if (!p.pov) { c.fillStyle = p.glass ? (p.t < 0.12 ? '#e6f4ff' : '#8ab0d0') : p.t < 0.1 ? '#fff3c2' : '#d0913a'; c.fillRect(Math.round(p.x), Math.round(p.y), p.glass ? 2 : 1, 1); }
    // the target marker: a slow red caret over whichever wall she can go through
    if (this.phase === 'hunt' && !g.cond.regenActive) for (const [k, x] of this.targets()) {
      const on = this.linedUp() === k, y = (k === 'office' ? 118 : 106) - (Math.floor(this.t * 3) % 2);
      if (on || Math.floor(this.t * 2) % 2) { c.fillStyle = on ? '#e35042' : '#6d1425'; for (let i = 0; i < 4; i++) c.fillRect(x - 3 + i, y + i, 7 - i * 2, 1); }
    }
    c.restore();
    if (g.cond.regenActive || this.phase === 'out') drawPossessionFX(gfx, this.t, 0.25 + this.letter * 0.4);
    const lb = Math.round(this.letter * 22);
    if (lb) { c.fillStyle = '#07080f'; c.fillRect(0, 0, 256, lb); c.fillRect(0, 240 - lb, 256, lb); }
    if (this.letter > 0.6) gfx.text(A.get('christine_regeneration').frame_labels[g.cond.rebuildFrame()].toUpperCase(), 248, 6, '#e35042', { align: 'right' });
  }
  drawOffice(c) {
    const [x0, x1, y0, y1] = this.sc.office, V = this.people.vandenberg, A = this.g.assets;
    if (this.done.office || (this.phase === 'burn')) {
      // the plate glass gone: a black hole, jagged teeth of glass left in the frame
      c.fillStyle = '#0c0a0a'; c.fillRect(x0, y0, x1 - x0, y1 - y0);
      c.fillStyle = '#8ab0d0'; for (let x = x0; x < x1; x += 3) { const h = 1 + ((x * 7) % 5); c.fillRect(x, y0, 1, h); c.fillRect(x + 1, y1 - 1 - ((x * 3) % 4), 1, 1 + ((x * 3) % 4)); }
      return;
    }
    if (V.state === 'inside') {   // him, behind the glass, dark against the lamp
      c.save(); c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); c.clip();
      this.silhouette(c, 'vandenberg', A.animFrame('vandenberg', 'idle', V.anim), 204 + Math.round(Math.sin(this.t * 1.3) * 3), 168, 1, '#120e0a', true);
      c.restore();
    }
  }
  drawBayDoor(c) {
    const sc = this.sc, [x0, x1] = sc.bay, top = sc.bayTop, h = Math.round((sc.curbY - top) * this.bayDoor);
    if (h <= 0) return;
    for (let y = top; y < top + h; y++) { const r = (y - top) % 6; c.fillStyle = r === 0 ? '#2a2e36' : r === 1 ? '#6a707c' : '#4e545e'; c.fillRect(x0, y, x1 - x0, 1); }
    if (h > 20) { c.fillStyle = '#07080c'; for (let i = 0; i < 4; i++) c.fillRect(x0 + 10 + i * 24, top + 14, 14, 4); }
    if (this.done.bay || this.phase === 'burn') {        // caved in: a ragged black hole the shape of her nose
      c.fillStyle = '#08090d';
      for (let y = top + 18; y < sc.curbY; y++) { const k = (y - top - 18) / (sc.curbY - top - 18), half = 20 + k * 22 + ((y * 7) % 5); c.fillRect(Math.round((x0 + x1) / 2 - half), y, Math.round(half * 2), 1); }
      c.fillStyle = '#8a8e96'; for (let i = 0; i < 8; i++) c.fillRect(x0 + 18 + i * 10, sc.curbY - 2 - (i * 5) % 7, 6, 1);
    }
  }
  drawFire(c) {
    const cols = ['#5e1414', '#8e1d18', '#dc4b22', '#f6952b', '#ffd24a', '#fff7d6'], t = this.t, sc = this.sc;
    const grow = Math.min(1, this.pt / 1.4);
    for (const [x0, x1, base, tall] of [[16, 150, 178, 70], [150, 270, 178, 64]]) for (let x = x0; x < x1; x++) {
      const h = Math.round(grow * (tall * 0.6 + tall * 0.4 * Math.sin(x * 0.21 + t * 7) * Math.sin(x * 0.07 - t * 3) + ((x * 7) % 9)));
      for (let y = 0; y < h; y++) {
        const k = y / Math.max(1, h); if (((x + y + Math.floor(t * 20)) & 3) === 0 && k > 0.6) continue;
        c.fillStyle = cols[Math.min(5, Math.floor((1 - k) * 6 * (0.75 + 0.25 * Math.sin(t * 23 + x))))]; c.fillRect(x, base - y, 1, 1);
      }
    }
    // the light of it on the forecourt
    for (let y = sc.curbY; y < 226; y++) for (let x = 0; x < 300; x++) if (bayer(x, y) < (1 - (y - sc.curbY) / 48) * 0.35 * grow * (0.8 + 0.2 * Math.sin(t * 17))) { c.fillStyle = '#8e1d18'; c.fillRect(x, y, 1, 1); }
  }
  // his view. Office: through the plate glass, her lamps growing. Bay: the closed door, light at its windows and seams.
  drawPov(gfx) {
    const g = this.g, c = gfx.ctx, A = g.assets, P = this.pov, t = this.t;
    const id = P.at === 'office' ? 'station_pov_office' : 'station_pov_bay';
    const sh = this.shake > 0 || P.rev > 0.5 ? Math.round(Math.sin(t * 70) * (P.rev > 0.8 ? 2 : 1)) : 0;
    c.save(); c.translate(sh, 0);
    A.draw(c, id, 0, 0, 0);
    const k = P.lunge >= 0 ? Math.min(SIZES.length - 1, Math.floor(P.lunge / (this.C.lunge / SIZES.length))) : -1;
    const s = k >= 0 ? SIZES[k] : 0.22 + P.rev * 0.22 + Math.sin(t * 40) * 0.004 * P.rev;
    if (P.at === 'office') {
      c.save(); c.beginPath(); c.rect(22, 34, 212, 130); c.clip();
      const by = 120 + Math.round(s * 46);
      for (let y = by - 2; y < by + 4 + s * 10; y++) for (let x = 128 - 70 * s; x < 128 + 70 * s; x++) if (bayer(x, y) < 0.45 * (1 - Math.abs(x - 128) / (70 * s))) { c.fillStyle = '#8a8a6a'; c.fillRect(Math.round(x), y, 1, 1); }
      this.front3(c, A, 128, by, s);
      const fl = Math.min(1, P.rev * 1.3 + (k >= 0 ? 1 : 0)), ly = by - Math.round(36 * s);
      if (fl > 0.4) for (let x = 22; x < 234; x++) { const a = (1 - Math.abs(x - 128) / 106) * fl; if (bayer(x, ly) < a * 0.8) { c.fillStyle = '#fff7d6'; c.fillRect(x, ly, 1, 1); } if (bayer(x, ly + 1) < a * 0.4) { c.fillStyle = '#d8d0a8'; c.fillRect(x, ly + 1, 1, 1); } }
      c.restore();
      c.save(); c.beginPath(); c.rect(22, 34, 212, 32); c.clip(); A.draw(c, id, 0, 0, 0); c.restore();   // the blind stays in front
      for (let i = 0; i < 18; i++) if (bayer(i * 11, i * 7) < 0.6) { c.fillStyle = '#e8eef4'; c.fillRect(30 + i * 11, 40 + ((i * 37) % 110), 1, 3); }
      c.save(); c.beginPath(); c.rect(0, 0, 256, 168); c.clip();
      const vy = 196 + Math.round(Math.sin(t * 9) * (P.rev > 0.6 ? 1 : 0));
      this.silhouette(c, 'vandenberg', 0, 209, vy - 1, 3, P.rev > 0.5 ? '#c8c6a8' : '#6a5a3a');
      this.silhouette(c, 'vandenberg', 0, 210, vy, 3, '#0a0808');
      c.restore();
    } else {
      // her light through the little windows and the seams, brighter as she revs
      const glow = 0.25 + P.rev * 0.75, lampX = [88, 168];
      for (let i = 0; i < 6; i++) { const wx = 34 + i * 33, near = Math.max(...lampX.map(lx => 1 - Math.abs(wx + 11 - lx) / 46)); if (near > 0) { c.fillStyle = near * glow > 0.6 ? '#fff7d6' : near * glow > 0.3 ? '#c8c6a8' : '#5a5a4a'; c.fillRect(wx, 97, 22, 8); } }
      for (let y = 36; y < 196; y += 10) for (let x = 24; x < 232; x++) if (bayer(x, y) < glow * 0.5 * Math.max(0, 1 - Math.min(...lampX.map(lx => Math.abs(x - lx))) / 60)) { c.fillStyle = '#d8d0a8'; c.fillRect(x, y, 1, 1); }
      c.fillStyle = glow > 0.6 ? '#fff7d6' : '#8a8a6a'; c.fillRect(24, 196, 208, 1);
      // her bumper pushing the slats in: two dents at bumper height, deeper as she revs, light at their lower lips
      const dent = k >= 0 ? 1 : Math.max(0, (P.rev - 0.25) / 0.75);
      if (dent > 0) for (const lx of lampX) for (let y = 150; y < 192; y++) for (let x = lx - 40; x < lx + 40; x++) {
        const d = Math.hypot((x - lx) / 40, (y - 172) / 20); if (d >= 1) continue;
        const v = (1 - d) * dent, up = y < 172;
        if (bayer(x, y) < v * (up ? 0.7 : 0.5)) { c.fillStyle = up ? '#1a1c22' : (v > 0.5 ? '#d8d0a8' : '#8a8e96'); c.fillRect(x, y, 1, 1); }
      }
      if (k >= 2) { c.fillStyle = '#07080c'; c.fillRect(128 - k * 26, 150 - k * 22, k * 52, k * 46); this.front3(c, A, 128, 200, s); }
      this.silhouette(c, 'richie', A.animFrame('richie', 'walk', t * 300), 195, 240, 3, glow > 0.5 ? '#c8c6a8' : '#5a5a4a', true);
      this.silhouette(c, 'richie', A.animFrame('richie', 'walk', t * 300), 197, 241, 3, '#08080a', true);
    }
    for (const p of this.sparks) if (p.pov) { c.fillStyle = p.glass ? (p.t < 0.15 ? '#ffffff' : '#a8c8e0') : '#8a8e96'; c.fillRect(Math.round(p.x), Math.round(p.y), 3, 2); }
    c.restore();
    drawPossessionFX(gfx, t, 0.15 + P.rev * 0.35);
  }
  // her, head-on, lamps blazing, at scale s with her wheels on y
  front3(c, A, cx, y, s) {
    const a = A.get('christine_front'), img = A.img('christine_front'), fw = a.frame_width, fh = a.frame_height, w = Math.round(fw * s), h = Math.round(fh * s);
    const prev = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false;
    for (const f of [0, 1]) c.drawImage(img, f * fw, 0, fw, fh, Math.round(cx - w / 2), Math.round(y - a.origin.y * s), w, h);
    c.imageSmoothingEnabled = prev;
  }
  // a figure as a flat dark shape (seen against light)
  silhouette(c, id, frame, x, y, scale, color, flip = false) {
    const A = this.g.assets, a = A.get(id), fw = a.frame_width, fh = a.frame_height;
    this.sil ??= document.createElement('canvas'); const o = this.sil; o.width = fw; o.height = fh;
    const oc = o.getContext('2d'); oc.clearRect(0, 0, fw, fh); A.draw(oc, id, frame, a.origin.x, a.origin.y, { flip });
    oc.globalCompositeOperation = 'source-in'; oc.fillStyle = color; oc.fillRect(0, 0, fw, fh); oc.globalCompositeOperation = 'source-over';
    const prev = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false;
    c.drawImage(o, Math.round(x - a.origin.x * scale), Math.round(y - a.origin.y * scale), fw * scale, fh * scale);
    c.imageSmoothingEnabled = prev;
  }
  beam(c, x0, y, x1) {
    const dir = Math.sign(x1 - x0), len = Math.abs(x1 - x0);
    for (let i = 0; i < len; i++) { const x = x0 + i * dir, k = i / len, sp = 2 + k * 22;
      for (let yy = Math.floor(y - sp * 0.4); yy < y + sp; yy++) if (((x * 7 + yy * 13) & 15) / 16 < (1 - k) * 0.5) { c.fillStyle = k < 0.25 ? '#fff7d6' : '#d8d0a8'; c.fillRect(x, yy, 1, 1); } }
  }
  drawList(gfx) {
    const gang = this.g.assets.data.chapter5.gang, struck = this.g.ch6?.killed || [];
    gfx.text('HER LIST', 8, 8, '#e35042', { shadow: null });
    gang.forEach((p, i) => {
      const y = 18 + i * 9, s = struck.includes(p.id);
      gfx.text(p.name, 8, y, s ? '#5a2a2a' : '#c8b8b0', { shadow: null });
      if (s) { gfx.ctx.fillStyle = '#e35042'; gfx.ctx.fillRect(7, y + 3, p.name.length * 6 + 1, 1); }
    });
  }
}
