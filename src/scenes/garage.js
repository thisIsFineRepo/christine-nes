// Darnell's Do-It-Yourself Garage: walkable side-view workshop, contextual interactions, regeneration test bench.
// Two modes: the Phase 1 test bench (free play, dev keys) and Chapter 2 (game.chapter: parts hunt, the radio
// possession where Christine walks Arnie herself, and the overnight change). Story rules live in story/chapter2.js.
import { fadeLayer, bayer } from '../engine/gfx.js';
import { drawDash } from '../ui/hud.js';
import { drawPad, drawPossessionFX } from '../ui/possession.js';

const STORY_FRAMES = { neglected: 0, restoring: 1, restoring_2: 6 };

export class GarageScene {
  constructor(game) {
    this.g = game; this.t = 0;
    this.arnie = { x: 40, face: 1, walking: false, anim: 0, interact: 0 };
    this.darnell = { x: 222, anim: 0 };
    this.glints = []; this.sparks = []; this.shake = 0; this.flash = 0; this.letter = 0;
    this.prompt = null; this.mendSeen = false; this.help = true;
  }
  get story() { return this.g.chapter ? this.g.story : null; }
  enter() {
    this.t = 0; this.fade = 1; this.pos = null; this.night = null; this.introDone = false;
    const s = this.story;
    if (!s) { this.g.audio.play('radio'); return; }
    this.g.audio.stopMusic();
    this.sync();
    if (s.at('overnight')) { this.arnie.x = 70; this.arnie.face = 1; this.night = { t: 0, step: -1 }; this.g.input.lock(() => ({})); }
    else if (s.at('morning')) { this.arnie.x = 70; this.g.audio.play('radio'); }
    else if (s.at('possession_garage')) { s.go('find_parts'); s.installed.pop(); s.carrying = s.d.parts[1].id; this.arnie.x = 128; } // resumed mid-scene: replay it
    else this.arnie.x = 40;
  }
  exit() { this.g.input.unlock(); }
  sync() { const s = this.story; if (!s) return; this.g.carStory = s.carStory; this.g.arnieLook = s.arnieLook; }
  get scene() { return this.g.assets.get('garage_background').scene; }
  carFrame() {
    if (this.night) return this.nightFrame();
    const st = this.g.carStory;
    if (st) return { sheet: 'christine_garage', frame: STORY_FRAMES[st] };
    return this.g.cond.garageFrame();
  }
  nightFrame() {
    const fr = this.g.assets.data.chapter2.overnight.frames; let f = fr[0];
    for (const k of fr) if (this.night.t >= k.t) f = k;
    return { sheet: f.sheet, frame: f.frame, lamps: f.lamps };
  }
  hotspotNear() {
    const x = this.arnie.x, d = this.g.dialogue, s = this.story;
    if (d.open || this.pos || this.night) return null;
    if (s) {
      if (s.at('find_parts')) {
        const p = s.partsLeft().find(q => Math.abs(q.x - x) < 10);
        if (p && !s.carrying) return { id: 'part', part: p, label: 'PICK UP' };
      }
      if (x < 34) return { id: 'door', label: s.at('morning') ? 'DRIVE OUT' : 'DOOR' };
      if (Math.abs(x - this.darnell.x) < 22) return { id: 'darnell', label: 'TALK' };
      if (x > 64 && x < 192) return { id: 'car', label: s.carrying ? 'FIT PART' : 'INSPECT' };
      if (x > 182 && x < 210) return { id: 'radio', label: 'RADIO' };
      return null;
    }
    if (x < 34) return { id: 'door', label: 'DRIVE OUT' };
    if (Math.abs(x - this.darnell.x) < 22) return { id: 'darnell', label: 'TALK' };
    if (x > 182 && x < 210) return { id: 'radio', label: 'RADIO' };
    if (x > 142 && x < 172) return { id: 'calendar', label: 'LOOK' };
    if (x > 64 && x < 192) return { id: 'car', label: 'INSPECT' };
    return null;
  }
  interact(h) {
    const g = this.g, id = h.id, late = g.arnieLook === 'late', variant = g.arnieLook, s = this.story;
    this.arnie.interact = 0.36;
    if (s) return this.interactChapter(h);
    if (id === 'car') {
      const key = g.carStory ? `car_${g.carStory}` : g.cond.damage > 0.05 ? (late ? 'car_damaged_late' : 'car_damaged') : late ? 'car_pristine_late' : 'car_pristine';
      g.dialogue.say(key, { variant });
    } else if (id === 'darnell') g.dialogue.say(this.mendSeen ? 'darnell_after_mend' : late ? 'darnell_late' : 'darnell', { variant });
    else if (id === 'radio') { g.audio.static(0.5); g.dialogue.say('radio', { variant }); }
    else if (id === 'calendar') g.dialogue.say('calendar', { variant });
    else if (id === 'door') g.dialogue.say('door', { variant, choice: ['YES', 'NO'], onDone: i => { if (i === 0) g.go('drive'); } });
  }
  interactChapter(h) {
    const g = this.g, s = this.story, variant = g.arnieLook;
    if (h.id === 'part') { s.pick(h.part.id); g.audio.sfx('confirm'); g.dialogue.say(h.part.found, { variant }); return; }
    if (h.id === 'car') {
      if (s.carrying) {
        const p = s.install(); this.sync();
        g.audio.sfx('creak'); g.audio.sfx('groan', 3 + s.installed.length * 2); this.flash = 0.2; this.shake = 0.15;
        this.burst(p.id === 'grille' ? 176 : 182, 168, 10, true);
        g.dialogue.say(p.installed, { variant: s.arnieLook });
      } else g.dialogue.say(s.at('morning') ? 'car_pristine' : s.at('find_parts') ? 'ch2_need_parts' : 'car_neglected', { variant });
    } else if (h.id === 'darnell') g.dialogue.say(s.at('morning') ? 'ch2_morning_darnell' : 'ch2_rules', { variant });
    else if (h.id === 'radio') { g.audio.static(0.5); g.dialogue.say('radio', { variant }); }
    else if (h.id === 'door') {
      if (!s.at('morning')) g.dialogue.say('ch2_door_locked', { variant });
      else g.dialogue.say('door', { variant, choice: ['YES', 'NO'], onDone: i => { if (i === 0) { s.go('drive_tutorial'); g.go('drive'); } } });
    }
  }
  // --- Chapter 2: the radio comes on and Christine walks Arnie to her ---
  startPossession() {
    const g = this.g; this.pos = { t: 0, talked: false, pulse: 0 };
    g.audio.static(0.7); g.audio.play('radio'); this.flash = 0.12;
  }
  updatePossession(dt) {
    const g = this.g, p = this.pos, s = this.story; p.t += dt;
    if (p.t > 0.9 && !g.input.locked) {
      g.audio.sfx('seize');
      g.input.lock(() => {
        if (p.leaving) return {};
        if (!p.talked) { const dx = 128 - this.arnie.x; return Math.abs(dx) > 2 ? { [dx > 0 ? 'right' : 'left']: true } : {}; }
        return { a: Math.floor(p.pulse / 1.3) % 2 === 1 && (p.pulse % 1.3) < 0.1 }; // she turns the pages herself
      });
    }
    if (g.input.locked && !p.talked && Math.abs(this.arnie.x - 128) <= 2 && p.t > 2.6) {
      p.talked = true; this.arnie.face = 1;
      g.dialogue.say('ch2_possessed_radio', { variant: 'mid', onDone: () => { p.leaving = 0.001; } });
    }
    if (p.talked) p.pulse += dt;
    if (p.leaving) {
      p.leaving += dt;
      if (p.leaving > 1.2) {
        s.go('overnight'); g.input.unlock();
        g.card = { lines: ['THAT NIGHT...'], next: 'garage', hold: 2.6 };
        g.go('card');
      }
    }
  }
  updateNight(dt) {
    const g = this.g, n = this.night, ov = g.assets.data.chapter2.overnight; n.t += dt;
    const fr = ov.frames; let i = -1; fr.forEach((k, j) => { if (n.t >= k.t) i = j; });
    if (i !== n.step) {
      n.step = i; const k = fr[i];
      if (k.sfx) g.audio.sfx(k.sfx, k.k);
      if (k.sfx === 'groan') { g.audio.sfx('creak'); this.shake = 0.2; this.burst(100 + Math.random() * 60, 165, 8, true); }
      if (k.lamps) { this.flash = 0.35; g.audio.sfx('lamps'); }
    }
    if (n.t > ov.length) {
      this.night = null; g.input.unlock(); g.cond.set(0); this.story.go('morning'); this.sync();
      this.fade = 1; g.audio.play('radio');
      g.dialogue.say('ch2_morning', { variant: 'mid' });
    }
  }
  update(dt, input) {
    const g = this.g, s = this.story; this.t += dt; this.fade = Math.max(0, this.fade - dt * 2);
    const sc = this.scene;
    // --- dev / test keys (test bench only) ---
    if (!s) {
      if (input.dev('Digit1')) { g.carStory = 'neglected'; g.cond.set(0); }
      if (input.dev('Digit2')) { g.carStory = 'restoring'; g.cond.set(0); }
      if (input.dev('Digit3')) { g.carStory = null; g.cond.set(0); }
      if (input.dev('Digit4')) { g.carStory = null; g.cond.set(0.3); }
      if (input.dev('Digit5')) { g.carStory = null; g.cond.set(0.6); }
      if (input.dev('Digit6') || input.dev('KeyV')) { g.carStory = null; g.cond.set(1); g.audio.sfx('wreck'); this.shake = 0.4; this.burst(128, 172, 14); }
      if (input.dev('KeyT')) { g.arnieLook = g.arnieLook === 'early' ? 'late' : 'early'; g.audio.sfx('blip'); }
      if (input.dev('KeyF')) { g.cond.charge = 1; g.audio.sfx('confirm'); }
    }
    if (input.dev('KeyH')) this.help = !this.help;
    if (s) {
      this.sync();
      if (s.at('garage_intro') && !this.introDone && this.t > 0.7) {
        this.introDone = true; g.dialogue.say('ch2_rules', { variant: 'early', onDone: () => s.go('find_parts') });
      }
      if (s.at('possession_garage') && !this.pos && !g.dialogue.open) this.startPossession();
      if (this.pos) this.updatePossession(dt);
      if (this.night) this.updateNight(dt);
    }

    if (g.dialogue.open) { g.dialogue.update(dt, input); this.arnie.walking = false; }
    else if (!this.night) {
      // walk (during a possession the "input" here is Christine's, not the player's)
      const ax = input.held('left') ? -1 : input.held('right') ? 1 : 0;
      const mending = g.cond.regenActive;
      this.arnie.walking = ax !== 0 && !mending;
      if (this.arnie.walking) { this.arnie.x = Math.max(sc.walkMin, Math.min(sc.walkMax, this.arnie.x + ax * (this.pos ? 34 : 52) * dt)); this.arnie.face = ax; }
      this.prompt = this.hotspotNear();
      if (this.prompt && input.pressed('a')) this.interact(this.prompt);
      if (input.pressed('start') && !g.input.locked) g.go('title');
    }
    this.arnie.anim += dt * 1000; this.darnell.anim += dt * 1000; this.arnie.interact = Math.max(0, this.arnie.interact - dt);
    this.darnell.face = this.arnie.x < this.darnell.x ? -1 : 1;

    // --- regeneration (hold SELECT) ---
    const holding = input.held('select') && !g.dialogue.open && !g.carStory && !s;
    if (input.pressed('select') && !g.dialogue.open && !s) {
      if (g.carStory) g.dialogue.say('car_neglected', { variant: g.arnieLook });
      else if (g.cond.damage <= 0.001) g.dialogue.say('mend_none');
      else if (g.cond.charge <= g.assets.data.handling.regen.minCharge) g.dialogue.say('mend_charge');
    }
    g.cond.update(dt, holding, 0);
    for (const e of g.cond.drain()) {
      if (e.type === 'regen_start') { g.audio.sfx('mend_start'); this.flash = 0.15; }
      if (e.type === 'regen_frame') { g.audio.sfx('creak'); g.audio.sfx('groan', e.frame); this.shake = 0.18; this.burst(128 + (Math.random() * 80 - 40), 160 + Math.random() * 20, 6, true); }
      if (e.type === 'regen_interrupt') g.audio.sfx('mend_stop');
      if (e.type === 'regen_complete') { g.audio.sfx('mend_done'); this.flash = 0.4; this.mendSeen = true; g.arnieLook = 'late'; g.dialogue.say('mend_done'); }
      if (e.type === 'regen_denied' && e.why === 'charge') g.audio.sfx('denied');
    }
    const mending = g.cond.regenActive || (this.night && this.night.t > 1.2 && this.night.t < 3.4);
    this.letter += ((mending ? 1 : 0) - this.letter) * Math.min(1, dt * 5);
    if (mending && Math.random() < dt * 30) this.glints.push({ x: 70 + Math.random() * 116, y: 140 + Math.random() * 46, t: 0 });
    this.glints = this.glints.filter(p => (p.t += dt) < 0.35);
    this.sparks = this.sparks.filter(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt; return p.t < 0.25; });
    this.shake = Math.max(0, this.shake - dt); this.flash = Math.max(0, this.flash - dt);
  }
  burst(x, y, n, regen = false) { for (let i = 0; i < n; i++) this.sparks.push({ x, y, vx: (Math.random() - 0.5) * 120, vy: -Math.random() * 90, t: 0, regen }); }
  draw(gfx) {
    const g = this.g, c = gfx.ctx, A = g.assets, sc = this.scene, s = this.story;
    const sx = this.shake > 0 ? Math.round((Math.random() - 0.5) * 3) : 0;
    c.save(); c.translate(sx, 0);
    A.draw(c, 'garage_background', 0, 0, 0);
    const mending = g.cond.regenActive, m = this.letter;
    // night: the shop is dark except for her
    if (this.night) c.drawImage(fadeLayer(13), 0, 0);
    // the world dims around her while she mends
    else if (m > 0.02) c.drawImage(fadeLayer(Math.round(m * 10)), 0, 0);
    // her own red glow pooling under the car
    const glow = this.night ? Math.min(1, this.night.t / 1.2) : Math.max(m, g.cond.settleTimer);
    if (glow > 0.05) {
      c.fillStyle = '#6d1425';
      for (let y = 182; y < 200; y++) for (let x = 40; x < 216; x++) {
        const e = Math.hypot((x - 128) / 90, (y - 190) / 9);
        if (e < 1 && bayer(x, y) < (1 - e) * 0.8 * glow) c.fillRect(x, y, 1, 1);
      }
    }
    // chapter parts waiting on the floor, each with a slow glint
    if (s?.at('find_parts')) for (const p of s.partsLeft()) {
      A.draw(c, 'ch2_props', A.get('ch2_props').frames[p.frame], p.x, sc.walkY);
      if (Math.floor(this.t * 1.5 + p.x) % 3 === 0) A.draw(c, 'ch2_props', 3, p.x + 3, sc.walkY - 6);
    }
    const cf = this.carFrame();
    const jx = mending ? (Math.floor(this.t * 30) % 2) : 0;
    A.draw(c, cf.sheet, cf.frame, sc.carX + jx, sc.carGroundY);
    // lamp layer: lamps lit only when she is pristine-ish or mending; separate manifest layer
    const lit = this.night ? cf.lamps : !g.carStory && (mending || g.cond.stage === 'pristine' || g.cond.stage === 'light');
    if (lit && (Math.floor(this.t * 8) % 7 || !mending)) A.draw(c, 'christine_garage_lights', this.night || g.cond.stage === 'pristine' || g.cond.stage === 'light' ? 0 : 1, sc.carX + jx, sc.carGroundY);
    for (const p of this.glints) A.draw(c, 'fx_glints', A.animFrame('fx_glints', 'twinkle', p.t * 1000), p.x, p.y);
    for (const p of this.sparks) { c.fillStyle = p.regen ? (p.t < 0.1 ? '#fff3e2' : '#ffab8a') : p.t < 0.1 ? '#fff3c2' : '#d0913a'; c.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }
    // people (Darnell has gone home for the night)
    if (!this.night) {
      const darnellFrame = A.animFrame('darnell', 'idle', this.darnell.anim);
      A.draw(c, 'darnell', darnellFrame, this.darnell.x, sc.walkY, { flip: this.darnell.face < 0 });
    }
    const wid = g.arnieLook === 'late' ? 'arnie_transformed' : 'arnie_early';
    const wf = this.arnie.interact > 0 ? A.animFrame(wid, 'interact', (0.36 - this.arnie.interact) * 1000)
      : this.arnie.walking ? A.animFrame(wid, 'walk', this.arnie.anim * (this.pos ? 0.65 : 1))
      : mending || this.night ? A.animFrame(wid, 'pose', this.arnie.anim) : A.animFrame(wid, 'idle', this.arnie.anim);
    if (this.night) c.globalAlpha = 0.55;
    A.draw(c, wid, wf, Math.round(this.arnie.x), sc.walkY, { flip: this.arnie.face < 0 });
    c.globalAlpha = 1;
    if (s?.carrying) { const p = s.d.parts.find(q => q.id === s.carrying); A.draw(c, 'ch2_props', A.get('ch2_props').frames[p.frame], Math.round(this.arnie.x) + this.arnie.face * 6, sc.walkY - 16); }
    c.restore();
    // letterbox during the mend (cinematic, the player still drives it by holding SELECT)
    const lb = Math.round(m * 22);
    if (lb) { c.fillStyle = '#07080f'; c.fillRect(0, 0, 256, lb); c.fillRect(0, 240 - lb, 256, lb); }
    if (m > 0.6 && !this.night) {
      const f = g.cond.rebuildFrame();
      gfx.text('REGENERATION', 8, 6, '#ffab8a');
      gfx.text(A.get('christine_regeneration').frame_labels[f].toUpperCase(), 248, 6, '#e35042', { align: 'right' });
      const w = Math.round(g.cond.charge * 60);
      c.fillStyle = '#1b2142'; c.fillRect(98, 228, 62, 4); c.fillStyle = '#e35042'; c.fillRect(99, 229, w, 2);
      gfx.text('RADIO', 66, 226, '#ffab8a');
    }
    if (this.flash > 0) c.drawImage(fadeLayer(Math.round(this.flash * 30), '#fff3e2'), 0, 0);
    g.dialogue.draw(gfx);
    // possession layer: red vignette, rolling interference, the dead pad
    if (g.input.locked) {
      drawPossessionFX(gfx, this.t, this.night ? 0.6 : 0.9);
      drawPad(gfx, g.input, 6, 6, this.t, this.night ? 'SHE IS WORKING' : 'SHE WALKS');
    }
    // prompts
    if (!g.dialogue.open && this.prompt && m < 0.1 && !g.input.locked) {
      const px = Math.round(this.arnie.x);
      gfx.text('{A}: ' + this.prompt.label, Math.max(30, Math.min(226, px)), 154, '#f3c66e', { align: 'center' });
    }
    if (s && !g.dialogue.open && !g.input.locked) {
      const obj = s.objective();
      if (obj) { c.fillStyle = '#07080fcc'; c.fillRect(0, 0, obj.length * 6 + 8, 11); gfx.text(obj, 4, 2, '#f3c66e', { shadow: null }); }
      if (this.help) { c.fillStyle = '#07080fcc'; c.fillRect(0, 230, 256, 10); gfx.text(this.pos ? 'SHE WALKS  {A} USE  {START} MENU' : 'ARROWS WALK  {A} USE  {START} MENU', 4, 231, '#8592a8', { shadow: null }); }
    } else if (this.help && !g.dialogue.open && m < 0.1 && !s) {
      c.fillStyle = '#07080fcc'; c.fillRect(0, 222, 256, 18);
      gfx.text('ARROWS WALK  {A} USE  HOLD {SELECT} REGENERATE', 4, 223, '#8592a8', { shadow: null });
      gfx.text('1-6 STATE  V WRECK  T ARNIE  F CHARGE', 4, 232, '#55617e', { shadow: null });
      // mini charge readout
      gfx.text(`CHG ${Math.round(g.cond.charge * 100)}`, 252, 4, '#e35042', { align: 'right' });
    }
    if (this.fade > 0) c.drawImage(fadeLayer(Math.round(this.fade * 16)), 0, 0);
    void drawDash;
  }
}
