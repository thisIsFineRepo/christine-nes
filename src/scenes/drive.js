// Rockbridge at night: overhead 3/4 driving, headlight + street-lamp lighting, oncoming van, impacts,
// checkpoints and roadside regeneration. Simulation (Vehicle/World/Condition) never reads art.
import { Chapter5 } from '../story/chapter5.js';
import { Vehicle } from '../sim/vehicle.js';
import { World } from '../sim/world.js';
import { bayer, fadeLayer } from '../engine/gfx.js';
import { drawDash } from '../ui/hud.js';
import { autopilot } from '../sim/autopilot.js';
import { drawPad, drawPossessionFX } from '../ui/possession.js';
import { Premonition } from './premonition.js';

const VIEW_H = 216;

export class DriveScene {
  constructor(game) { this.g = game; }
  enter() {
    const g = this.g, L = g.assets.data.level, H = g.assets.data.handling;
    this.world = new World(L, H);
    this.car = new Vehicle(H.christine, L.start.x, L.start.y, (L.start.heading * Math.PI) / 180);
    this.cam = { x: this.car.x - 128, y: this.car.y - 140 };
    this.checkpoint = { x: L.start.x, y: L.start.y, a: this.car.a, label: L.checkpoints[0].label };
    this.reached = new Set(['gate']);
    this.fx = []; this.skids = []; this.rain = [...Array(60)].map(() => ({ x: Math.random() * 256, y: Math.random() * VIEW_H, z: 0.4 + Math.random() * 0.8 }));
    this.shake = 0; this.banner = { text: 'ROCKBRIDGE, CA', t: 2.5 }; this.t = 0; this.goal = false; this.fade = 1;
    this.directMode = false;
    // Chapter 2: tutorial prompts, then Christine takes the wheel (possession) and shows Arnie her fire
    this.story = g.chapter ? g.story : null; this.pos = null; this.prem = new Premonition(); this.flashW = 0;
    g.cond.burning = false; g.input.unlock();
    // a story route from another chapter: g.driveDef = { banner, objective, goal, lines, hit, end, dry, burning, goalPrompt, variant, onDone }
    this.def = g.driveDef || null;
    // regeneration on the road is hers only once she has shown him (Chapter 5); the free garage proof keeps it
    g.cond.unlocked = !this.story || Chapter5.regenUnlocked();
    if (this.def) { this.story = null; g.cond.set(0); this.banner = { text: this.def.banner, t: 2.5 }; this.travel = 0; this.said = new Set(); this.seizing = null; }
    if (this.story) {
      const s = this.story;
      if (s.at('possession_drive', 'morning')) s.go('drive_tutorial');
      if (s.at('drive_free')) this.reached.add('bend');
      this.tut = { acc: 0, last: { x: this.car.x, y: this.car.y } };
      this.banner = { text: s.at('drive_tutorial') ? 'FIRST DRIVE' : 'ROCKBRIDGE, CA', t: 2.5 };
    }
    this.light = document.createElement('canvas'); this.light.width = 256; this.light.height = VIEW_H;
    this.lctx = this.light.getContext('2d'); this.lid = this.lctx.createImageData(256, VIEW_H);
    g.audio.stopMusic();
    if (this.def) { if (this.def.burning) g.cond.burning = true; else g.audio.play('radio'); }
  }
  exit() { this.g.audio.engine(false); this.g.input.unlock(); this.g.audio.stopSample(); this.g.cond.burning = false; this.g.cond.unlocked = true; }
  respawn() {
    const c = this.car, cp = this.checkpoint;
    c.x = cp.x; c.y = cp.y; c.a = cp.a; c.vx = c.vy = 0; this.banner = { text: cp.label, t: 1.5 }; this.g.audio.sfx('confirm');
  }
  update(dt, input) {
    const g = this.g, car = this.car, cond = g.cond, W = this.world;
    this.t += dt; this.fade = Math.max(0, this.fade - dt * 1.5);
    if (input.dev('KeyM')) { this.directMode = !this.directMode; this.banner = { text: this.directMode ? 'STEER: DIRECT' : 'STEER: CLASSIC', t: 1.2 }; }
    if (input.dev('KeyV')) { cond.set(Math.min(1, cond.damage + 0.35)); g.audio.sfx('impact', 0.8); this.shake = 0.3; }
    if (input.dev('KeyF')) cond.charge = 1;   // dev: fill charge (R is regenerate now)
    if (input.dev('Backspace') || (input.held('select') && input.pressed('start'))) { this.respawn(); return; }
    if (this.pos && this.updatePossession(dt, input)) return; // inside the premonition: no simulation
    this.flashW = Math.max(0, this.flashW - dt * 3);
    if (g.dialogue.open) { if (this.seizing && g.input.locked) g.input.unlock(); g.dialogue.update(dt, input); g.audio.engine(true, 0, 0, cond.damage); return; }
    if (this.goal) {
      if (input.pressed('a') || input.pressed('start')) {
        if (this.def) this.def.onDone();
        else if (this.story) { this.story.done = true; this.story.go('end'); g.card = { lines: g.assets.data.chapter2.end_card, next: () => g.startCh3(false), portrait: 'arnie_mid_portrait', hold: 9 }; g.go('card'); }
        else g.go('garage');
      }
      g.audio.engine(true, 0, 0, cond.damage); return;
    }
    if (input.pressed('start') && !input.locked) { g.go(this.story || this.def ? 'title' : 'garage'); return; }

    const mending = cond.regenActive;
    let ctl = { throttle: input.held('a') || (!this.directMode && input.held('up')) ? 1 : 0, brake: input.held('b') || (!this.directMode && input.held('down')) ? 1 : 0, steer: (input.held('right') ? 1 : 0) - (input.held('left') ? 1 : 0) };
    if (this.directMode && (input.axis.x || input.axis.y)) {
      ctl = { throttle: 1, brake: input.held('b') ? 1 : 0, steer: 0, targetHeading: Math.atan2(input.axis.y, input.axis.x) };
    }
    if (mending) { ctl = { throttle: 0, brake: 0, steer: 0 }; car.vx *= 0.85; car.vy *= 0.85; } // she settles on her springs while mending
    const surf = W.surfaceAt(car.x, car.y);
    const { vR } = car.step(dt, ctl, surf, cond.damage);
    const impacts = W.integrate(car, dt);
    W.updateVan(dt, car);
    if (W.van?.honk > 0) { if (W.van.honk > 0.5) g.audio.sfx('horn'); W.van.honk = 0; }
    const minI = g.assets.data.handling.damage.minImpact, scale = g.assets.data.handling.damage.impactScale;
    if (this.def && impacts.some(im => im.strength >= minI) && this.def.hit && !this.said.has('hit')) { this.said.add('hit'); this.pendingLine = this.def.hit; }
    for (const im of impacts) {
      if (im.strength < minI) { if (im.strength > 4) g.audio.sfx('scrape'); continue; }
      const k = Math.min(1, (im.strength - minI) / 120);
      cond.hit(im.panel, (im.strength - minI) * scale);
      g.audio.sfx('impact', k);
      this.shake = Math.min(0.5, 0.12 + k * 0.4);
      for (let i = 0; i < 6 + k * 14; i++) this.fx.push({ kind: 'spark', x: im.x, y: im.y, vx: (Math.random() - 0.5) * 140, vy: (Math.random() - 0.5) * 140, t: 0 });
      if (k > 0.4) for (let i = 0; i < 6; i++) this.fx.push({ kind: 'glass', x: im.x, y: im.y, vx: (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 60, t: 0 });
    }
    // skids when the tail slides
    if (Math.abs(vR) > 22 && Math.abs(car.speed) > 30) {
      const [fx, fy] = car.fwd; const back = 16;
      for (const side of [-7, 7]) this.skids.push({ x: car.x - fx * back - fy * side, y: car.y - fy * back + fx * side, t: 0 });
      if (Math.random() < dt * 8) g.audio.sfx('skid', Math.min(1, Math.abs(vR) / 60));
    }
    if (this.skids.length > 400) this.skids.splice(0, this.skids.length - 400);
    // smoke from a hurt engine
    if (cond.damage > 0.55 && Math.random() < dt * (cond.damage * 10)) {
      const [fx, fy] = car.fwd; this.fx.push({ kind: 'smoke', x: car.x + fx * 18, y: car.y + fy * 18 - 6, vx: -fx * 10, vy: -12, t: 0 });
    }
    // while she burns: embers shed off the back and a smoke trail that leans away from her motion
    if (cond.burning) {
      const [fx, fy] = car.fwd;
      if (Math.random() < dt * 40) this.fx.push({ kind: 'ember', x: car.x - fx * 14 + (Math.random() - 0.5) * 18, y: car.y - fy * 14 - 8 + (Math.random() - 0.5) * 10, vx: -car.vx * 0.35 + (Math.random() - 0.5) * 50, vy: -car.vy * 0.35 - 20 - Math.random() * 30, t: 0 });
      if (Math.random() < dt * 14) this.fx.push({ kind: 'smoke', x: car.x - fx * 10, y: car.y - fy * 10 - 14, vx: -car.vx * 0.25, vy: -car.vy * 0.25 - 16, t: 0 });
    }
    // regeneration on the road: stop, hold SELECT
    cond.update(dt, input.held('select'), car.speed);
    for (const e of cond.drain()) {
      if (e.type === 'regen_start') { g.audio.sfx('mend_start'); this.banner = { text: 'SHE HEALS', t: 1 }; }
      if (e.type === 'regen_frame') { g.audio.sfx('creak'); g.audio.sfx('groan', e.frame); this.shake = 0.12; }
      if (e.type === 'regen_interrupt') g.audio.sfx('mend_stop');
      if (e.type === 'regen_complete') { g.audio.sfx('mend_done'); this.banner = { text: 'WHOLE AGAIN', t: 1.5 }; }
      if (e.type === 'regen_denied') { g.audio.sfx('denied'); this.banner = { text: e.why === 'moving' ? 'STOP TO HEAL' : e.why === 'charge' ? 'RADIO ONLY HISSES' : e.why === 'pristine' ? 'ALREADY PERFECT' : 'NOT YET', t: 1 }; }
    }
    if (cond.regenActive && Math.random() < dt * 40) {
      const [fx, fy] = car.fwd, u = (Math.random() - 0.5) * 44, v = (Math.random() - 0.5) * 16;
      this.fx.push({ kind: 'glint', x: car.x + fx * u - fy * v, y: car.y + fy * u + fx * v - 6, vx: 0, vy: -6, t: 0 });
    }
    // checkpoints
    const cp = W.checkpointAt(car.x, car.y);
    if (cp && !this.reached.has(cp.id)) {
      this.reached.add(cp.id); this.checkpoint = { x: cp.x, y: cp.y, a: car.a, label: cp.label };
      this.banner = { text: cp.label, t: 2 }; g.audio.sfx('confirm');
      if (this.def ? cp.id === this.def.goal : cp.goal) { this.goal = true; if (this.seizing) { this.seizing = null; g.input.unlock(); }
        if (this.def) { if (this.def.autoEnd) { this.def.onDone(); return; } if (this.def.end) g.dialogue.say(this.def.end, { variant: this.def.variant }); }
        else { g.audio.play('radio'); g.dialogue.say(this.story ? 'ch2_goal' : 'drive_goal'); } }
      if (cp.id === 'bend' && this.story?.at('drive_tutorial')) this.seize();
    }
    if (this.story?.at('drive_tutorial')) this.tutorial(dt, input);
    if (this.def && !this.goal) {
      this.travel += Math.abs(car.speed) * dt;
      for (const l of this.def.lines || []) if (this.travel > l.at && !this.said.has(l.key)) { this.said.add(l.key); this.pendingLine = this.pendingLine || l.key; }
      // def.seize: stretches of road where she takes the wheel (input locked to the autopilot), shown on the pad
      for (const z of this.def.seize || []) if (!this.seizing && !z.done && this.travel > z.at) {
        z.done = true; this.seizing = { z, until: this.travel + z.len, t: 0, fn: () => autopilot(this.car, W.level.road.points, { maxSpeed: z.speed }) };
        g.input.lock(this.seizing.fn); g.audio.sfx('seize'); this.flashW = 0.4;
        if (z.line) this.pendingLine = this.pendingLine || z.line;
      }
      if (this.seizing && !g.input.locked) g.input.lock(this.seizing.fn);   // a line was on screen: the player had the button to read it
      if (this.seizing) { this.seizing.t += dt; if (this.travel > this.seizing.until) { this.seizing = null; g.input.unlock(); g.audio.sfx('release'); } else if (Math.random() < dt * 1.5) g.audio.sfx('roar', 0.5); }
      if (this.pendingLine) { g.dialogue.say(this.pendingLine, { variant: this.def.variant }); this.pendingLine = null; }
    }
    this.fx = this.fx.filter(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92; return p.t < (p.kind === 'smoke' ? 0.55 : p.kind === 'glint' ? 0.35 : p.kind === 'ember' ? 0.7 : 0.3); });
    if (!this.def?.dry) for (const s of this.rain) { s.y += (150 + s.z * 120) * dt; s.x -= (20 + s.z * 15) * dt; if (s.y > VIEW_H) { s.y = -4; s.x = Math.random() * 272; } if (s.x < -4) s.x += 260; }
    // camera: lookahead along velocity, smoothed, integer
    const C = g.assets.data.handling.camera;
    let lx = car.vx * C.lookahead, ly = car.vy * C.lookahead; const ll = Math.hypot(lx, ly);
    if (ll > C.maxLookahead) { lx *= C.maxLookahead / ll; ly *= C.maxLookahead / ll; }
    const tx = car.x + lx - 128, ty = car.y + ly - VIEW_H / 2 - 8;
    this.cam.x += (tx - this.cam.x) * Math.min(1, dt * C.smoothing); this.cam.y += (ty - this.cam.y) * Math.min(1, dt * C.smoothing);
    const [MW, MH] = this.world.level.size;
    this.cam.x = Math.max(0, Math.min(MW - 256, this.cam.x)); this.cam.y = Math.max(0, Math.min(MH - VIEW_H, this.cam.y));
    this.shake = Math.max(0, this.shake - dt);
    this.banner.t -= dt;
    g.audio.engine(true, car.speed, ctl.throttle, cond.damage);
  }
  // ---------- Chapter 2 ----------
  tutorial(dt, input) {
    const s = this.story, step = s.d.tutorial[s.tutorial], car = this.car; if (!step) return;
    const t = this.tut; let done = false;
    if (step.until === 'speed') done = car.speed > step.value;
    if (step.until === 'distance') { t.acc += Math.hypot(car.x - t.last.x, car.y - t.last.y); done = t.acc > step.value; }
    if (step.until === 'brake') { if (input.held('b')) t.acc += dt; done = t.acc > step.value; }
    t.last = { x: car.x, y: car.y };
    if (done) { s.tutorial++; s.save(); t.acc = 0; this.g.audio.sfx('confirm'); }
  }
  seize() {
    const g = this.g, P = g.assets.data.chapter2.possession_drive, pts = this.world.level.road.points;
    this.story.go('possession_drive');
    this.pos = { t: 0, phase: 'drive', skip: 0, ignited: false }; this.blinked = false;
    g.audio.stopMusic(); g.audio.sfx('seize'); g.audio.playSample(P.audio, { gain: 1 });
    g.input.lock(() => autopilot(this.car, pts, P.autopilot));
    this.prem.reset();
  }
  // returns true while the cinematic owns the frame (the simulation is paused)
  updatePossession(dt, input) {
    const g = this.g, p = this.pos, P = g.assets.data.chapter2.possession_drive;
    p.t += dt;
    if (input.rawHeld('a') || input.rawHeld('start')) p.skip += dt; else p.skip = 0;
    if (p.skip > 0.8 && p.t < P.release) { g.audio.stopSample(); p.t = P.release; }
    if (P.ignite !== false && !p.ignited && p.t > 1.2) { p.ignited = true; g.cond.burning = true; g.audio.sfx('ignite'); this.shake = 0.35; }
    if (p.ignited && Math.random() < dt * 5) g.audio.sfx('crackle');
    // Chapter 2 no longer burns (Arnie is never in the burning car): without visions the cue is the drive
    // itself, with one blink of darkness at the black mark
    const phase = p.t >= P.release ? 'release' : P.visions === false ? (p.t >= P.black && p.t < P.station ? 'black' : 'drive')
      : p.t >= P.road ? 'road' : p.t >= P.station ? 'station' : p.t >= P.black ? 'black' : 'drive';
    if (phase !== p.phase) {
      p.phase = phase;
      if (phase === 'black') { g.audio.engine(false); this.prem.reset(); this.blinked = true; }
      if (phase === 'drive' && this.blinked) { this.flashW = 0.6; g.audio.sfx('roar', 0.8); }
      if (phase === 'station' || phase === 'road') { g.audio.sfx('ignite'); this.prem.reset(); }
      if (phase === 'release') {
        g.cond.burning = false; g.input.unlock(); g.audio.stopSample(); g.audio.sfx('release');
        this.car.vx = this.car.vy = 0; this.flashW = 1; this.pos = null;
        this.story.go('drive_free'); this.banner = { text: 'ROCKBRIDGE HIGH', t: 1.5 };
        g.dialogue.say('ch2_released', { variant: 'mid' });
        return true;
      }
    }
    if (p.phase === 'drive') { if (Math.random() < dt * 2) g.audio.sfx('roar', 0.6); return false; }
    p.dt = dt; return true;
  }
  drawPossessionShot(gfx) {
    const c = gfx.ctx, A = this.g.assets, p = this.pos, P = this.g.assets.data.chapter2.possession_drive;
    c.fillStyle = '#000'; c.fillRect(0, 0, 256, 240);
    if (p.phase === 'station') this.prem.drawStation(gfx, A, p.t - P.station, p.dt || 1 / 60);
    if (p.phase === 'road') this.prem.drawRoad(gfx, A, p.t - P.road, p.dt || 1 / 60);
    if (p.phase === 'black' && Math.floor(p.t * 10) % 3 === 0) { c.fillStyle = '#2a0808'; c.fillRect(0, 119, 256, 2); }
    drawPossessionFX(gfx, p.t, p.phase === 'black' ? 0.3 : 0.5);
    drawPad(gfx, this.g.input, 6, 6, p.t, P.visions === false ? 'CHRISTINE HAS THE WHEEL' : 'SHE IS SHOWING YOU');
    if (p.skip > 0) gfx.text('HOLD {A} TO SKIP', 250, 230, '#55617e', { align: 'right', shadow: null });
  }
  drawVeiled(c, index, x, y) {
    // the hero car stays legible at night: re-lay her art over the darkness at reduced strength
    c.globalAlpha = 0.78; this.g.assets.draw(c, 'christine_drive', index, x, y); c.globalAlpha = 1;
  }
  lighting(camX, camY) {
    // Per-pixel night: damp ambient dark, street lamps, and the car's twin headlamp cones.
    const car = this.car, cond = this.g.cond, L = this.world.level, d = this.lid.data;
    const [fx, fy] = car.fwd;
    const lampsOk = cond.stage !== 'mangled' || (Math.floor(this.t * 9) % 4 === 0);
    const reach = cond.stage === 'damaged' ? 100 : 128;
    const pools = L.lamps.filter(l => l.x - camX > -l.r && l.x - camX < 256 + l.r && l.y - camY > -l.r && l.y - camY < VIEW_H + l.r);
    const hx = car.x + fx * 22 - camX, hy = car.y + fy * 22 - camY - 3;
    const fire = cond.burning ? 96 : 0, fcx = car.x - camX, fcy = car.y - camY - 8, fflick = 0.8 + 0.2 * Math.sin(this.t * 27) * Math.sin(this.t * 9.3);
    for (let y = 0; y < VIEW_H; y++) for (let x = 0; x < 256; x++) {
      let l = 0.2, warm = 0, cold = 0;
      for (const p of pools) {
        const dd = Math.hypot(x - (p.x - 10 - camX), (y - (p.y - 3 - camY)) * 1.15) / p.r;
        if (dd < 1) { const v = (1 - dd) * 0.95; l = Math.max(l, v + 0.2); if (p.color === '#bbd4ba') cold = Math.max(cold, v); else warm = Math.max(warm, v); }
      }
      if (lampsOk) {
        const dx = x - hx, dy = y - hy, dist = Math.hypot(dx, dy);
        if (dist < reach) {
          const along = (dx * fx + dy * fy), across = Math.abs(-dx * fy + dy * fx);
          if (along > -4) {
            const spread = 6 + along * 0.42;
            const v = Math.max(0, 1 - across / spread) * (1 - dist / reach);
            l = Math.max(l, Math.min(1, v * 1.5 + 0.2));
          }
        }
      }
      if (fire) { const fd = Math.hypot(x - fcx, (y - fcy) * 1.3) / fire; if (fd < 1) { const v = (1 - fd) * fflick; l = Math.max(l, v + 0.25); warm = Math.max(warm, v * 1.3); } }
      const b = bayer(x, y), o = (y * 256 + x) * 4;
      // three quantised darkness levels via ordered dither, NES-like banding
      const dark = l > 0.75 ? 0 : l > 0.5 ? (b < (0.75 - l) * 4 ? 0.45 : 0) : l > 0.3 ? (b < (0.5 - l) * 5 ? 0.75 : 0.45) : 0.75 + (b < 0.5 ? 0.08 : 0);
      if (fire && warm > 0.3) { const hot = warm > 0.85; d[o] = hot ? 246 : 220; d[o + 1] = hot ? 149 : 75; d[o + 2] = hot ? 43 : 34; d[o + 3] = b < (warm - 0.2) * 0.75 ? (hot ? 120 : 95) : Math.round(dark * 120); }
      else if (warm > 0.15 && dark < 0.5) { d[o] = 243; d[o + 1] = 198; d[o + 2] = 110; d[o + 3] = b < warm * 0.35 ? 70 : 0; }
      else if (cold > 0.15 && dark < 0.5) { d[o] = 187; d[o + 1] = 212; d[o + 2] = 186; d[o + 3] = b < cold * 0.35 ? 60 : 0; }
      else { d[o] = 7; d[o + 1] = 8; d[o + 2] = 24; d[o + 3] = Math.round(dark * 255); }
    }
    this.lctx.putImageData(this.lid, 0, 0);
    return this.light;
  }
  draw(gfx) {
    const g = this.g, c = gfx.ctx, A = g.assets, car = this.car, cond = g.cond;
    if (this.pos && this.pos.phase !== 'drive') return this.drawPossessionShot(gfx);
    const sh = this.shake > 0 ? Math.round((Math.random() - 0.5) * this.shake * 8) : 0;
    const camX = Math.round(this.cam.x) + sh, camY = Math.round(this.cam.y);
    c.save(); c.beginPath(); c.rect(0, 0, 256, VIEW_H); c.clip();
    c.drawImage(A.img('road_night'), camX, camY, 256, VIEW_H, 0, 0, 256, VIEW_H);
    c.fillStyle = '#20232bcc';
    for (const s of this.skids) c.fillRect(Math.round(s.x - camX), Math.round(s.y - camY), 2, 2);
    // shadows (runtime, never baked into sprites)
    const shadow = (x, y) => { c.fillStyle = '#07080f'; for (let j = -5; j <= 7; j++) for (let i = -22; i <= 22; i++) if (Math.hypot(i / 22, j / 8) < 1 && bayer(i, j) < 0.5) c.fillRect(x + i + 2, y + j + 3, 1, 1); };
    const v = this.world.van;
    const drawVan = () => { if (!v) return; const hi = Math.round((((v.a * 180) / Math.PI + 90 + 360) % 360) / 22.5) % 16; A.draw(c, 'dairy_van', hi, Math.round(v.x - camX), Math.round(v.y - camY)); };
    const hi = car.headingIndex16();
    const cx = Math.round(car.x - camX), cy = Math.round(car.y - camY);
    shadow(cx, cy);
    if (v && v.y < car.y) drawVan();
    A.draw(c, 'christine_drive', cond.driveRow() * 16 + hi, cx, cy);
    if (v && v.y >= car.y) drawVan();
    // fire layer test (V past mangled shows the burning state)
    for (const p of this.fx) {
      const px = Math.round(p.x - camX), py = Math.round(p.y - camY);
      if (p.kind === 'spark') A.draw(c, 'fx_sparks', Math.min(3, Math.floor(p.t / 0.075)), px, py);
      else if (p.kind === 'smoke') A.draw(c, 'fx_smoke', Math.min(3, Math.floor(p.t / 0.14)), px, py);
      else if (p.kind === 'glint') A.draw(c, 'fx_glints', A.animFrame('fx_glints', 'twinkle', p.t * 1000), px, py);
      else if (p.kind !== 'ember') { c.fillStyle = p.t < 0.15 ? '#fff3c2' : '#d0913a'; c.fillRect(px, py, 1, 1); }
    }
    // darkness, then emissive layers on top so lamps glow through the night
    c.drawImage(this.lighting(camX, camY), 0, 0);
    // Christine carries her own faint light: redraw her over the night with a light dither veil
    this.drawVeiled(c, cond.driveRow() * 16 + hi, cx, cy);
    A.draw(c, 'christine_lights', (cond.stage === 'mangled' ? 16 : 0) + hi, cx, cy);
    for (const p of this.fx) if (p.kind === 'ember') { c.fillStyle = p.t < 0.2 ? '#fff7d6' : p.t < 0.45 ? '#ffd24a' : '#dc4b22'; c.fillRect(Math.round(p.x - camX), Math.round(p.y - camY), 1, 1); }
    // independent fire layer: the burning Fury (story state) or a fully wrecked, unhealed one
    const igniting = this.pos && this.pos.t < 1.7 && (Math.floor(this.pos.t * 20) % 2);
    if ((cond.burning && !igniting) || (cond.damage >= 1 && !cond.regenActive)) A.draw(c, 'christine_flames', A.animFrame('christine_flames', 'burn', this.t * 1000) * 16 + hi, cx, cy);
    if (!this.def?.dry) for (const s of this.rain) { c.fillStyle = s.z > 0.9 ? '#8a9ab0' : '#4a5468'; const rx = Math.round(s.x), ry = Math.round(s.y); c.fillRect(rx, ry, 1, 1); c.fillRect(rx + 1, ry - 2, 1, 2); }
    c.restore();
    drawDash(g, gfx, { speed: car.speed, cond, mending: cond.regenActive });
    if (this.banner.t > 0) {
      const w = this.banner.text.length * 6 + 16;
      gfx.frame(128 - w / 2, 12, w, 18); gfx.text(this.banner.text, 128, 17, '#f3c66e', { align: 'center' });
    }
    if (this.story) {
      const obj = this.pos ? '' : this.story.objective();
      if (obj && !this.goal) { const w = obj.length * 6 + 8; c.fillStyle = '#07080fcc'; c.fillRect(128 - w / 2, 34, w, 11); gfx.text(obj, 128, 36, '#f3c66e', { align: 'center', shadow: null }); }
    } else if (this.def) {
      const obj = this.goal || this.seizing ? '' : this.def.objective;
      if (obj) { const w = obj.length * 6 + 8; c.fillStyle = '#07080fcc'; c.fillRect(128 - w / 2, 34, w, 11); gfx.text(obj, 128, 36, '#f3c66e', { align: 'center', shadow: null }); }
    } else if (this.t < 6 && !this.goal) gfx.text('{GAS} GAS  {BRAKE} BRAKE  STOPPED: HOLD {SELECT}', 128, 36, '#b9c4d2', { align: 'center' });
    if (this.pos) { drawPossessionFX(gfx, this.pos.t, Math.min(1, this.pos.t / 1.5), VIEW_H); drawPad(gfx, g.input, 6, 34, this.pos.t, 'CHRISTINE HAS THE WHEEL'); }
    if (this.seizing && !g.dialogue.open) { drawPossessionFX(gfx, this.seizing.t, Math.min(0.7, this.seizing.t), VIEW_H); drawPad(gfx, g.input, 6, 34, this.seizing.t, 'SHE HAS THE WHEEL'); }
    if (this.goal && !g.dialogue.open) gfx.text(this.def?.goalPrompt || '{A}: BACK TO THE GARAGE', 128, 160, '#97e4d3', { align: 'center' });
    g.dialogue.draw(gfx);
    if (this.fade > 0) c.drawImage(fadeLayer(Math.round(this.fade * 16)), 0, 0);
    if (this.flashW > 0) c.drawImage(fadeLayer(Math.round(this.flashW * 16), '#fff7d6'), 0, 0);
  }
}
