// Chapter 8, "Darnell's - Final Showdown". The perspective reverses: you are Dennis and Leigh, and she is the boss.
// Every attack is telegraphed the same way (her lamps flare and flicker, the engine climbs, the horn), so it can be learned.
//   in       the garage after hours. Dennis goes for the loader; Leigh waits by the office.
//   arnie    her lamps come on in bay 20. Arnie is at the wheel. She hits the office: a white cut; he doesn't get up.
//   leigh    you are Leigh. Get to the switch on the far wall and hold A to open the back door. She charges the length of
//            the floor; drop into the grease pit (DOWN) or get up the office stairs (UP). Caught, she knocks you down.
//   door     the door rolls up; the crawler loader grinds in. Leigh goes up the stairs.
//   loader   you are Dennis. LEFT/RIGHT drive, A swings the bucket up and slams it down. Meet her charge with the drop
//            and she crumples; miss it and she rams the loader. Hurt enough, she backs off and rebuilds herself, stage by
//            stage: drive in and slam her before it finishes. Every rebuild is faster than the last. Stalled? Hold A.
//            Crowd her (park the loader on her bumper) and she throws it back across the floor: the bucket only
//            hurts her when it meets a charge, or a rebuild. After every drop the arms need a moment to lift.
//   finish   she's down: hold A and drive the bucket over her.
//   won      her lamps flicker once. The radio, a few notes. Nothing.
import { fadeLayer, bayer } from '../engine/gfx.js';
import { K } from '../engine/input.js';
import { drawPossessionFX } from '../ui/possession.js';

export class ShowdownScene {
  constructor(game) { this.g = game; }
  enter() {
    const g = this.g; this.sc = g.assets.get('arena').scene; this.C = g.assets.data.chapter8;
    this.t = 0; this.pt = 0; this.frameDt = 1 / 60; this.timers = []; this.sparks = []; this.white = 0; this.shake = 0; this.flash = 0; this.shout = null; this.said = new Set(); this.leaving = 0;
    this.car = { x: this.sc.bayX, face: -1, v: 0, state: 'dark', st: 0, lamps: 0, damage: 0, mendT: 0, mends: 0, target: null };
    this.leigh = { x: 236, y: this.sc.walkY, face: -1, at: 'floor', anim: 0, walking: false, stun: 0, hold: 0, hits: 0 };
    this.dz = { x: -80, hp: this.C.loader.hp, slam: 0, stall: 0, anim: 0, moving: false };
    this.dennis = { x: 212, hidden: false }; this.cam = null;
    g.cond.set(0); g.input.unlock(); g.audio.stopMusic();
    const s = g.ch8, beat = s?.beat;
    if (beat === 'loader') this.startLoader(true); else if (beat === 'leigh') this.startLeigh(true); else { this.phase = 'in'; this.after(0.8, () => this.say('ch8_in', () => { this.dennis.walk = true; this.after(4.2, () => this.startArnie()); })); }
  }
  exit() { this.g.audio.engine(false); this.g.audio.stopMusic(); }
  after(sec, fn) { this.timers.push({ at: this.t + sec, fn }); }
  say(key, then) { this.g.dialogue.say(key, { variant: 'late', onDone: then }); }
  go(p) { this.phase = p; this.pt = 0; }
  yell(key) { if (this.said.has(key) && !['interrupt'].includes(key)) return; this.said.add(key); const [who, text] = this.C.shouts[key]; this.shout = { who, text, t: 2.6 }; }
  startArnie() {
    const g = this.g, car = this.car; this.go('arnie'); this.dennis.hidden = true;
    car.lamps = 1.2; g.audio.sfx('lamps'); g.audio.play('radio'); g.audio.engine(true, 20, 0.3, 0);
    this.after(1.2, () => this.say('ch8_arnie', () => {
      g.audio.stopMusic(); this.aim(car, this.sc.stairs[1] + 64);
      car.onHit = () => {
        this.white = 1.6; g.audio.sfx('impact', 1); g.audio.sfx('glass'); g.audio.engine(false); car.v = 0; car.state = 'still'; car.x = this.sc.stairs[1] + 70;
        this.after(1.8, () => this.say('ch8_arnie_gone', () => { car.state = 'back'; car.target = this.sc.bayX; car.face = -1; }));
      };
    }));
  }
  startLeigh(resume) {
    const g = this.g, car = this.car, L = this.leigh; this.go('leigh'); g.ch8?.go('leigh'); this.dennis.hidden = true;
    car.x = this.sc.bayX; car.face = -1; car.v = 0; this.idle(car); L.x = 318; L.y = this.sc.landingY; L.at = 'landing';
    if (!resume || true) this.say('ch8_leigh_go');
  }
  startLoader(resume) {
    const g = this.g, car = this.car; this.go('loader'); g.ch8?.go('loader'); this.dennis.hidden = true;
    this.leigh.at = 'landing'; this.leigh.x = 330; this.leigh.y = this.sc.landingY; this.leigh.face = -1;
    car.x = this.sc.bayX; car.face = -1; car.v = 0; car.damage = 0; car.mends = 0; car.state = 'recoil'; car.target = 300;
    if (resume || this.dz.x >= 90) this.dz.x = 90; else { this.dz.x = -80; this.dz.enter = true; }
    g.audio.engine(true, 30, 0.5, 0);
  }
  // her cycle
  idle(car) { car.state = 'idle'; car.st = 0; }
  aim(car, target, secs = null) { car.state = 'aim'; car.st = 0; car.target = target; car.aimSecs = secs; car.face = Math.sign(target - car.x) || car.face; this.g.audio.sfx('lamps'); }
  front(car = this.car) { return car.x + car.face * 61; }
  dzFront() { return this.dz.x + 62; }
  update(dt, input) {
    const g = this.g, D = g.dialogue;
    if (D.open) { D.update(dt, input); return; }
    this.t += dt; this.pt += dt; this.frameDt = dt;
    for (const tm of this.timers.splice(0)) if (this.t >= tm.at) tm.fn(); else this.timers.push(tm);
    this.white = Math.max(0, this.white - dt); this.shake = Math.max(0, this.shake - dt); this.flash = Math.max(0, this.flash - dt);
    if (this.shout) { this.shout.t -= dt; if (this.shout.t <= 0) this.shout = null; }
    for (const p of this.sparks) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 220 * dt; } this.sparks = this.sparks.filter(p => p.t < 0.55);
    if (this.leaving) { this.leaving += dt; if (this.leaving > 1.2) this.done(); return; }
    this.car.lamps = Math.max(0, this.car.lamps - dt);
    if (this.phase === 'in' && this.dennis.walk) {
      const d = this.dennis, L = this.leigh; d.x -= 44 * dt; if (d.x < 34 && !d.hidden) { d.hidden = true; g.audio.sfx('door'); }
      if (L.at === 'floor') { const dx = this.sc.stairs[0] - L.x; L.walking = Math.abs(dx) > 2; L.face = 1; L.anim += dt * 1000; if (L.walking) L.x += Math.sign(dx) * 40 * dt; else { L.at = 'landing'; L.x = 330; L.y = this.sc.landingY; L.face = -1; } }
    }
    if (this.phase === 'arnie') this.updateCar(dt, null);
    if (this.phase === 'arnie' && this.car.state === 'home') this.startLeigh(false);
    if (this.phase === 'leigh') this.updateLeigh(dt, input);
    if (this.phase === 'door') this.updateDoor(dt);
    if (this.phase === 'loader' || this.phase === 'finish') this.updateLoader(dt, input);
  }
  // shared: her motion through aim -> charge -> stop, with hit tests against whatever's in front of her
  updateCar(dt, hitTest) {
    const g = this.g, car = this.car, H = this.C.her, A = g.audio;
    car.st += dt;
    if (car.state === 'aim') {
      car.lamps = 0.3 + (Math.floor(car.st * 14) % 2) * 0.2;      // flaring, flickering: the tell
      A.engine(true, 30 + car.st * 120, 0.8, car.damage);
      if (car.st >= (car.aimSecs ?? (this.phase === 'leigh' ? this.C.leigh.aim : H.aim))) { car.state = 'charge'; car.st = 0; A.sfx('horn'); A.sfx('roar', 1); }
      if (car.double && car.st > 0.35 && !car.honked) { car.honked = true; A.sfx('horn'); }
    } else if (car.state === 'charge') {
      const top = this.phase === 'leigh' || this.phase === 'arnie' ? this.C.leigh.speed : H.speed;
      car.v = Math.min(top, car.v + 520 * dt); car.x += car.face * car.v * dt; car.lamps = 1;
      A.engine(true, car.v, 1, car.damage);
      if (car.onHit && Math.abs(car.x - car.target) < 8) { const f = car.onHit; car.onHit = null; f(); return; }
      if (hitTest?.()) return;
      if ((car.face < 0 && car.x <= car.target) || (car.face > 0 && car.x >= car.target)) { car.x = car.target; car.state = 'stop'; car.st = 0; A.sfx('skid', 1.4); this.spark(this.front(), this.sc.groundY - 2, false, 6); }
    } else if (car.state === 'stop') {
      car.v = 0; A.engine(true, 10, 0.1, car.damage);
      if (car.st > 0.3) { car.face = -car.face; this.idle(car); }
    } else if (car.state === 'back' || car.state === 'recoil') {
      const dir = Math.sign(car.target - car.x); car.x += dir * (car.state === 'recoil' ? 120 : 70) * dt; A.engine(true, 30, 0.4, car.damage);
      if (Math.abs(car.target - car.x) < 3) { car.x = car.target; car.face = -1; car.state = 'home'; car.st = 0; }
    }
  }
  updateLeigh(dt, input) {
    const g = this.g, car = this.car, L = this.leigh, C = this.C.leigh, sc = this.sc;
    // her pattern: idle at one end, aim, charge to the other end
    if (car.state === 'idle' && car.st > C.idle) this.aim(car, car.x > 300 ? C.ends[0] : C.ends[1]);
    else if (car.state === 'idle') { car.st += dt; this.g.audio.engine(true, 12, 0.2, 0); }
    this.updateCar(dt, () => {
      if (L.at !== 'floor' || L.stun > 0) return false;
      if (Math.abs(L.x - car.x) < 56 && (L.x - car.x) * car.face > -24) {        // caught in the open, in front of her
        L.hits++; L.stun = C.stun; L.hold = 0; this.white = 0.25; this.shake = 0.3; g.audio.sfx('thump'); g.audio.sfx('gasp');
        L.x = Math.max(16, Math.min(sc.w - 16, car.x - car.face * 66)); L.face = car.face;
      }
      return false;
    });
    L.anim += dt * 1000; L.stun = Math.max(0, L.stun - dt);
    const inPit = L.x > sc.pit[0] + 6 && L.x < sc.pit[1] - 6, atStairs = L.x > sc.stairs[0] - 4 && L.x < sc.stairs[1] + 4;
    if (L.stun > 0) { L.walking = false; return; }
    if (L.at === 'landing') {
      if (input.pressed('down') || input.pressed('left')) { L.at = 'floor'; L.x = sc.stairs[0]; L.y = sc.walkY; L.face = -1; g.audio.sfx('thump'); }
      return;
    }
    if (L.at === 'pit') { if (input.pressed('up') || (!input.held('down') && (input.held('left') || input.held('right')))) { L.at = 'floor'; g.audio.sfx('thump'); } return; }
    if (input.pressed('down') && inPit) { L.at = 'pit'; L.walking = false; g.audio.sfx('thump'); return; }
    if (input.pressed('up') && atStairs) { L.at = 'landing'; L.x = 318; L.y = sc.landingY; L.walking = false; return; }
    const mv = (input.held('right') ? 1 : 0) - (input.held('left') ? 1 : 0);
    L.walking = !!mv && !L.hold; if (L.walking) { L.x = Math.max(12, Math.min(sc.w - 12, L.x + mv * C.walk * dt)); L.face = mv; }
    // the switch
    if (Math.abs(L.x - sc.switchX) < 10 && input.held('a')) {
      L.hold += dt; L.face = -1; L.walking = false;
      if (Math.floor(L.hold * 6) !== Math.floor((L.hold - dt) * 6)) g.audio.sfx('blip');
      if (L.hold >= C.switch_secs) {
        g.audio.sfx('door'); g.audio.sfx('wreck'); this.go('door'); this.doorT = 0; car.state = 'back'; car.target = sc.bayX; car.face = 1;
        this.say('ch8_door');
      }
    } else L.hold = Math.max(0, L.hold - dt * 2);
  }
  updateDoor(dt) {
    const g = this.g, car = this.car, L = this.leigh, sc = this.sc;
    this.doorT += dt; this.updateCar(dt, null);
    // Leigh runs for the stairs and climbs; the loader grinds in under the door
    if (L.at === 'floor') { const dx = sc.stairs[0] - L.x; L.walking = Math.abs(dx) > 2; L.face = Math.sign(dx) || 1; L.anim += dt * 1000; if (L.walking) L.x += Math.sign(dx) * 70 * dt; else { L.at = 'landing'; L.x = 330; L.y = sc.landingY; } }
    if (L.at === 'pit') L.at = 'floor';
    if (this.doorT > 1.2) { this.dz.x = Math.min(90, this.dz.x + 40 * dt); this.dz.anim += dt; g.audio.engine(true, 30, 0.6, 0); }
    if (this.dz.x >= 90 && car.state === 'home' && L.at === 'landing') this.startLoader(false);
  }
  updateLoader(dt, input) {
    const g = this.g, car = this.car, dz = this.dz, H = this.C.her, Ld = this.C.loader, sc = this.sc, A = g.audio;
    dz.slam = Math.max(0, dz.slam - dt); dz.cool = Math.max(0, (dz.cool || 0) - dt);
    const dropping = dz.slam > 0 && dz.slam < Ld.slam_secs * (1 - Ld.drop_from);
    // the loader
    if (this.phase === 'finish') {
      this.crushing = input.held('a');
      const over = dz.x + 62 >= car.x - 6;
      if (input.held('a') && !over) { dz.x = Math.min(car.x - 68, dz.x + 46 * dt); dz.anim += dt; this.crushing = false; }
      if (input.held('a') && over) { this.crush = Math.min(1, this.crush + dt / H.crush_secs); dz.anim += dt; this.shake = 0.06; if (Math.random() < dt * 30) this.spark(car.x - 20 + Math.random() * 60, sc.groundY - 20, Math.random() < 0.4); if (Math.floor(this.t * 4) !== Math.floor((this.t - dt) * 4)) A.sfx(Math.random() < 0.5 ? 'creak' : 'wreck'); }
      A.engine(true, input.held('a') ? 60 : 20, input.held('a') ? 1 : 0.3, 0);
      if (this.crush >= 1) { this.go('won'); A.engine(false); car.lamps = 0; this.white = 0.3; this.after(1.4, () => { car.lamps = 0.25; A.sfx('lamps'); }); this.after(2.0, () => { A.static(0.5); A.play('radio'); }); this.after(3.0, () => { A.stopMusic(); A.static(0); }); this.after(4.2, () => this.say('ch8_win', () => { this.leaving = 0.001; })); }
      return;
    }
    if (dz.enter) { dz.x = Math.min(90, dz.x + 40 * dt); dz.anim += dt; if (dz.x >= 90) dz.enter = false; return; }
    if (dz.stall > 0) {
      if (input.held('a')) { dz.stall -= dt; if (Math.floor(this.t * 6) !== Math.floor((this.t - dt) * 6)) A.sfx('cough'); if (dz.stall <= 0) { dz.hp = Ld.restart_hp; A.sfx('roar', 0.8); } }
      A.engine(false);
    } else {
      const mv = (input.held('right') ? 1 : 0) - (input.held('left') ? 1 : 0);
      dz.moving = !!mv; if (mv) { dz.x = Math.max(70, Math.min(this.front() - 64, dz.x + mv * Ld.speed * dt)); dz.anim += dt * mv; }
      if (input.pressed('a') && dz.slam === 0 && !(dz.cool > 0)) { dz.slam = Ld.slam_secs; dz.cool = Ld.slam_secs + Ld.slam_recover; A.sfx('creak'); }
      if (dz.slam > 0 && dz.slam - dt <= Ld.slam_secs * (1 - Ld.drop_from) && dz.slam > Ld.slam_secs * (1 - Ld.drop_from) - dt) A.sfx('thump');
      A.engine(true, mv ? 40 : 22, mv ? 0.7 : 0.3, 0);
    }
    // her
    const home = Math.min(sc.bayX, Math.max(300, dz.x + H.home_gap));
    // crowded: the loader parked on her bumper. She doesn't wait to be hit: a short flare, the horn, and she throws it back.
    const gap = this.front() - this.dzFront();
    if (['idle', 'home', 'aim'].includes(car.state) && gap < H.crowd && dz.stall <= 0) { car.state = 'shove'; car.st = 0; car.lamps = 0.6; A.sfx('horn'); this.yell('crowd'); }
    if (car.state === 'shove') {
      car.st += dt; car.lamps = 0.3 + (Math.floor(car.st * 20) % 2) * 0.3; A.engine(true, 60 + car.st * 200, 1, car.damage);
      if (car.st >= H.shove_tell) {
        dz.x = Math.max(70, dz.x - H.shove_push); dz.slam = 0; this.shake = 0.6; this.white = 0.08;
        A.sfx('impact', 1); A.sfx('scrape'); this.spark(this.dzFront() + H.shove_push, sc.groundY - 30, false, 14);
        dz.hp--; if (dz.hp <= 0) { dz.stall = Ld.restart_secs; A.sfx('mend_stop'); this.yell('stall'); }
        car.x = Math.min(sc.bayX, car.x); car.state = 'home'; car.st = 0;
      }
    }
    if (car.state === 'idle') { car.st += dt; if (car.st > H.idle) { car.mustAttack = false; car.n = (car.n || 0) + 1; car.double = car.mends >= 1 && !car.wasDouble; car.wasDouble = car.double; car.honked = false; this.aim(car, dz.x + 62 + 61); this.yell(car.double ? 'double' : 'aim'); } }
    else if (car.state === 'home') {
      if (car.again) { car.again = false; car.double = false; this.aim(car, dz.x + 62 + 61, H.again_aim); A.sfx('horn'); }
      else if (car.damage >= H.mend_at && !car.mustAttack) { car.state = 'mend'; car.st = 0; car.mendT = 0; A.sfx('mend_start'); this.yell('mend'); }
      else { car.st += dt; if (car.st > H.idle * 0.5) this.idle(car); }
    } else if (car.state === 'mend') {
      const secs = H.mend_secs[Math.min(car.mends, H.mend_secs.length - 1)], f0 = Math.floor(car.mendT / secs * 8);
      car.mendT += dt; const f1 = Math.floor(car.mendT / secs * 8);
      if (f1 !== f0) { A.sfx('creak'); A.sfx('groan', f1); this.shake = 0.1; }
      if (Math.random() < dt * 26) this.spark(car.x - 50 + Math.random() * 100, sc.groundY - 8 - Math.random() * 30, Math.random() < 0.4, 1);
      A.engine(true, 6, 0.1, car.damage);
      // the interrupt: the bucket comes down on her while she's rebuilding
      if (dropping && this.front() - this.dzFront() < 18) {
        car.damage = Math.min(1, car.damage + H.interrupt_damage); car.mends++; A.sfx('mend_stop'); A.sfx('impact', 1); A.sfx('wreck');
        this.white = 0.2; this.shake = 0.4; this.spark(this.front(), sc.groundY - 24, true, 14); dz.slam = 0; this.yell('interrupt');
        if (car.damage >= 1) return this.beaten();
        car.mustAttack = true; car.state = 'shove'; car.st = H.shove_tell * 0.5;   // and she throws the bucket off her
      } else if (car.mendT >= secs) {
        car.damage = Math.max(0, car.damage - H.mend_heal); car.mends++; car.lamps = 1.2; A.sfx('mend_done'); A.sfx('lamps'); this.yell('mended'); this.idle(car);
      }
    }
    this.updateCar(dt, () => {
      if (car.state !== 'charge' || car.face > 0) return false;
      if (this.front() > this.dzFront()) return false;
      // contact. Bucket coming down: she crumples. Otherwise she rams the loader.
      if (dropping && dz.stall <= 0) {
        car.damage = Math.min(1, car.damage + H.hit_damage); A.sfx('impact', 1); A.sfx('glass'); this.white = 0.12; this.shake = 0.35; this.spark(this.front(), sc.groundY - 20, true, 12); this.yell('crushed');
      } else {
        car.damage = Math.min(1, car.damage + H.glance_damage); A.sfx('impact', 0.8); A.sfx('scrape'); this.shake = 0.5; this.spark(this.dzFront(), sc.groundY - 30, false, 10);
        if (dz.stall <= 0) { dz.hp--; this.yell('rammed'); if (dz.hp <= 0) { dz.stall = Ld.restart_secs; A.sfx('mend_stop'); this.yell('stall'); } }
        dz.x = Math.max(70, dz.x - 10);
      }
      car.x = this.dzFront() + 62; car.v = 0;
      if (car.damage >= 1) { this.beaten(); return true; }
      car.state = 'recoil'; car.target = home; if (car.double) { car.again = true; car.target = Math.min(home, car.x + H.again_back); } return true;
    });
    g.cond.set(car.damage);
  }
  beaten() { const car = this.car; car.state = 'down'; car.v = 0; car.lamps = 0; this.crush = 0; this.go('finish'); this.yell('beaten'); this.g.audio.sfx('wreck'); this.g.ch8?.go('finish'); }
  done() {
    const g = this.g, s = g.ch8; if (s) { s.done = true; s.go('end'); }
    g.card = { lines: this.C.end_card, portrait: 'dennis_portrait', hold: 9, next: () => g.startEpilogue(false) }; g.go('card');
  }
  spark(x, y, glass, n = 3) { for (let i = 0; i < n; i++) this.sparks.push({ x, y, vx: (Math.random() - 0.5) * 140, vy: -Math.random() * 110, t: 0, glass }); }
  camX() {
    const sc = this.sc, L = this.leigh, d = this.dennis;
    let x;
    if (this.phase === 'in') x = (d.hidden ? L.x : (d.x + L.x) / 2) - 128; else
    if (this.phase === 'leigh') x = L.x - 128;
    else if (this.phase === 'door') x = Math.min(L.x, this.dz.x) - 60;
    else if (this.phase === 'loader' || this.phase === 'finish' || this.phase === 'won') x = (this.dz.x - 56 + this.car.x + 61) / 2 - 128;
    else x = (this.car.x + 300) / 2 - 128;
    x = Math.max(0, Math.min(sc.w - 256, x));
    if (this.cam == null || Math.abs(x - this.cam) > 300) this.cam = x; else this.cam += (x - this.cam) * Math.min(1, this.frameDt * 3);
    return Math.round(this.cam);
  }
  draw(gfx) {
    const g = this.g, c = gfx.ctx, A = g.assets, sc = this.sc, car = this.car, L = this.leigh, dz = this.dz, H = this.C.her;
    c.fillStyle = '#000'; c.fillRect(0, 0, 256, 240);
    const sx = this.camX() - (this.shake > 0 ? Math.round(Math.sin(this.t * 90) * 2) : 0);
    c.save(); c.translate(-sx, 0);
    A.draw(c, 'arena', 0, 0, 0);
    // the back door, rolling up
    if (this.phase !== 'in' && this.phase !== 'arnie' && this.phase !== 'leigh') { const k = Math.min(1, (this.doorT ?? 9) / 1.2), h = Math.round(k * (sc.groundY - 70)); c.fillStyle = '#0a0c12'; c.fillRect(sc.door[0], sc.groundY - h, sc.door[1] - sc.door[0], h); for (let y = sc.groundY - h; y < sc.groundY; y += 7) { c.fillStyle = '#141a28'; c.fillRect(sc.door[0], y, sc.door[1] - sc.door[0], 1); } }
    // Dennis on foot, heading out to the lot
    if (!this.dennis.hidden) A.draw(c, 'dennis', A.animFrame('dennis', this.dennis.walk ? 'walk' : 'idle', this.t * 1000), Math.round(this.dennis.x), sc.walkY, { flip: !!this.dennis.walk });
    // Leigh (in the pit she's below the floor line; the pit lip is drawn back over her)
    const lw = L.walking ? 'walk' : L.hold > 0 ? 'interact' : 'idle';
    const ly = L.at === 'pit' ? sc.walkY + 14 : L.y, lf = A.animFrame('leigh', lw, L.anim);
    c.save(); if (L.stun > 0) { c.translate(Math.round(L.x), ly); c.scale(1, 0.55); A.draw(c, 'leigh', lf, 0, 0, { flip: L.face < 0 }); } else A.draw(c, 'leigh', lf, Math.round(L.x), ly, { flip: L.face < 0 }); c.restore();
    if (L.at === 'pit') { c.drawImage(A.img('arena'), sc.pit[0], sc.groundY + 1, sc.pit[1] - sc.pit[0], 36, sc.pit[0], sc.groundY + 1, sc.pit[1] - sc.pit[0], 36); }
    // her: damage frames, or the rebuild sequence while she mends
    const x = Math.round(car.x), jx = car.state === 'mend' ? Math.floor(this.t * 30) % 2 : 0;
    if (car.state === 'mend') { const secs = H.mend_secs[Math.min(car.mends, H.mend_secs.length - 1)]; A.draw(c, 'christine_regeneration', Math.min(7, Math.floor(car.mendT / secs * 8)), x + jx, sc.groundY, { flip: car.face < 0 }); }
    else if (this.phase === 'finish' || this.phase === 'won') { const cf = g.cond.garageFrame(); c.save(); c.translate(x, sc.groundY); c.scale(1, 1 - 0.32 * (this.crush || 0)); A.draw(c, cf.sheet, 5, 0, 0, { flip: car.face < 0 }); c.restore(); }
    else { const cf = g.cond.garageFrame(); A.draw(c, cf.sheet, cf.frame, x, sc.groundY, { flip: car.face < 0 }); }
    const lit = car.lamps > 0 && (car.lamps > 0.45 || Math.floor(this.t * 16) % 2);
    if (lit) { A.draw(c, 'christine_garage_lights', 0, x, sc.groundY, { flip: car.face < 0 }); this.beam(c, x + car.face * 60, sc.groundY - 16, car.face, car.state === 'aim' ? 0.7 : 0.45); }
    // the loader
    if (dz.x > -70) {
      const Ld = this.C.loader, k = dz.slam > 0 ? 1 - dz.slam / Ld.slam_secs : 1;
      const f = this.phase === 'finish' ? (this.crushing && Math.floor(this.t * 5) % 2 ? 0 : 4) : this.phase === 'won' ? 0 : dz.slam > 0 ? (k < Ld.drop_from ? 2 : k < Ld.drop_from + 0.2 ? 4 : 0) : 0;
      A.draw(c, 'loader', f + (f < 4 ? Math.floor(dz.anim * 8) % 2 : 0), Math.round(dz.x), sc.groundY + 2);
      if (dz.stall > 0) { c.fillStyle = '#5a5e68'; for (let i = 0; i < 4; i++) c.fillRect(Math.round(dz.x) - 30 + i * 3, 150 - ((this.t * 30 + i * 7) % 30), 2, 2); }
    }
    for (const p of this.sparks) { c.fillStyle = p.glass ? (p.t < 0.12 ? '#e6f4ff' : '#8ab0d0') : p.t < 0.1 ? '#fff3c2' : '#d0913a'; c.fillRect(Math.round(p.x), Math.round(p.y), p.glass ? 2 : 1, 1); }
    c.restore();
    if (car.state === 'aim' || car.state === 'mend') drawPossessionFX(gfx, this.t, car.state === 'mend' ? 0.35 : 0.2);
    if (this.white > 0) c.drawImage(fadeLayer(this.white > 0.6 ? 16 : Math.round(this.white / 0.6 * 16), this.white > 0.6 || this.white < 0.3 ? '#fff7d6' : '#000'), 0, 0);
    this.hud(gfx);
    g.dialogue.draw(gfx);
    if (this.leaving) c.drawImage(fadeLayer(Math.min(16, Math.round(this.leaving * 16))), 0, 0);
  }
  beam(c, x0, y, dir, k) {
    for (let i = 0; i < 150; i++) { const x = x0 + i * dir, f = i / 150, sp = 2 + f * 22; for (let yy = Math.floor(y - sp * 0.4); yy < y + sp; yy++) if (bayer(x, yy) < (1 - f) * k) { c.fillStyle = f < 0.25 ? '#fff7d6' : '#d8d0a8'; c.fillRect(x, yy, 1, 1); } }
  }
  hud(gfx) {
    const g = this.g, c = gfx.ctx, car = this.car, dz = this.dz, L = this.leigh, sc = this.sc;
    if (g.dialogue.open) return;
    let p = null;
    if (this.phase === 'leigh') {
      gfx.text('OPEN THE BACK DOOR', 8, 6, '#f3c66e');
      const inPit = L.x > sc.pit[0] + 6 && L.x < sc.pit[1] - 6, atStairs = L.x > sc.stairs[0] - 4 && L.x < sc.stairs[1] + 4;
      p = L.at === 'landing' ? 'DOWN: GO DOWN' : L.at === 'pit' ? 'UP: CLIMB OUT' : Math.abs(L.x - sc.switchX) < 10 ? 'HOLD {A}: OPEN THE DOOR' : inPit ? 'DOWN: INTO THE PIT' : atStairs ? 'UP: THE STAIRS' : 'LEFT/RIGHT: RUN';
      if (L.hold > 0) { c.fillStyle = '#1b0a0e'; c.fillRect(88, 206, 80, 5); c.fillStyle = '#2e8a4a'; c.fillRect(89, 207, Math.round(78 * L.hold / this.C.leigh.switch_secs), 3); }
    }
    if (this.phase === 'loader' || this.phase === 'finish') {
      // her condition, and the loader's
      gfx.text('CHRISTINE', 8, 6, '#e35042'); c.fillStyle = '#1b0a0e'; c.fillRect(8, 16, 82, 5); c.fillStyle = '#e35042'; c.fillRect(9, 17, Math.round(80 * (1 - car.damage)), 3);
      gfx.text('LOADER', 248, 6, '#f3c66e', { align: 'right' }); for (let i = 0; i < this.C.loader.hp; i++) { c.fillStyle = i < dz.hp ? '#f3c66e' : '#3a3424'; c.fillRect(248 - 6 - i * 7, 16, 5, 5); }
      if (car.state === 'mend') { const H = this.C.her, secs = H.mend_secs[Math.min(car.mends, H.mend_secs.length - 1)]; gfx.text('SHE IS REBUILDING', 128, 28, '#ffab8a', { align: 'center' }); c.fillStyle = '#1b0a0e'; c.fillRect(78, 38, 100, 5); c.fillStyle = '#ffab8a'; c.fillRect(79, 39, Math.round(98 * car.mendT / secs), 3); }
      p = this.phase === 'finish' ? 'HOLD {A}: PUT HER DOWN' : dz.stall > 0 ? 'STALLED! HOLD {A}: RESTART' : car.state === 'mend' ? 'GET TO HER, {A}: SLAM HER' : 'LEFT/RIGHT: DRIVE   {A}: SLAM THE BUCKET';
      if (this.phase === 'finish') { c.fillStyle = '#1b0a0e'; c.fillRect(88, 206, 80, 5); c.fillStyle = '#f3c66e'; c.fillRect(89, 207, Math.round(78 * (this.crush || 0)), 3); }
    }
    if (p) { const w = K(p).length * 6 + 12; gfx.frame(128 - w / 2, 216, w, 18); gfx.text(p, 128, 221, '#f3c66e', { align: 'center' }); }
    if (this.shout) { const sp = this.g.assets.data.dialogue.speakers[this.shout.who]?.name || ''; const w = Math.min(250, Math.max(this.shout.text.length, sp.length) * 6 + 12); gfx.frame(128 - w / 2, 48, w, 26); gfx.text(sp, 128 - w / 2 + 6, 52, '#f3c66e'); gfx.text(this.shout.text, 128 - w / 2 + 6, 62, '#eee7d4'); }
  }
}
