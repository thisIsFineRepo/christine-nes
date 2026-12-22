// Chapter 5, "The Resurrection". Darnell's garage, three times over.
//   wreck    night. Buddy, Rich, Moochie and Vandenberg take tools to her, blow by blow; the damage model
//            steps her from pristine to mangled. You are her: you can't move (SELECT, the mend, is refused:
//            "NOT YET"), but you can look. LEFT/RIGHT picks a face, hold A to remember it. They keep at her
//            until she has all four; then one lamp they missed comes on by itself. The list carries into Ch.6.
//   morning  Arnie finds her. Darnell. Arnie sends him home.
//   showme   that night, alone. The radio comes on (the user-supplied possession clip, audio "possession"); "OKAY. SHOW ME." Hold SELECT and she rebuilds stage by
//            stage on the regeneration sheet: let go and she stops where she is; the first mend is yours to trigger.
//            Finishing unlocks regeneration for the campaign.
import { fadeLayer, bayer } from '../engine/gfx.js';
import { drawPad } from '../ui/possession.js';
import { K } from '../engine/input.js';

export class ResurrectionScene {
  constructor(game) { this.g = game; }
  enter() { this.clipWait = 0;
    const g = this.g, A = g.assets;
    this.C = A.data.chapter5; this.sc = A.get('garage_background').scene; this.s = g.ch5;
    this.t = 0; this.pt = 0; this.fade = 1; this.shake = 0; this.flash = 0; this.letter = 0; this.lamp = 0;
    this.sparks = []; this.glints = []; this.timers = []; this.padT = 0; this.padCap = ''; this.prompt = '';
    this.gang = this.C.gang.map(m => ({ ...m, swing: 0, anim: Math.random() * 1000, gone: false }));
    this.arnie = { x: 70, face: 1, walking: false, anim: 0 };
    this.look = 0; this.mem = this.gang.map(() => 0); this.watching = false;
    g.dialogue.top = true;   // the car is the subject: keep the box off her
    g.input.unlock(); g.audio.stopMusic(); g.cond.burning = false; g.cond.regenActive = false; g.cond.settleTimer = 0;
    this.begin(this.s.beat === 'card' ? 'wreck' : this.s.beat);
  }
  exit() { this.g.dialogue.top = false; this.g.input.unlock(); this.g.audio.stopMusic(); this.g.audio.stopSample(); }
  after(sec, fn) { this.timers.push({ at: this.t + sec, fn }); }
  say(key, then) { this.g.dialogue.say(key, { variant: 'late', onDone: then }); }

  begin(phase) {
    const g = this.g, s = this.s, C = this.C;
    this.phase = phase; this.pt = 0; this.prompt = ''; s.go(phase);
    if (phase === 'wreck') {
      g.cond.set(0); this.blow = 0; this.wrecking = false;
      this.after(1.0, () => this.say('ch5_in', () => { this.wrecking = true; this.nextBlowAt = this.t + 0.4; this.after(1.4, () => this.say('ch5_watch', () => { this.watching = true; this.watchT = 0; })); }));
    } else if (phase === 'morning') {
      g.cond.set(1); this.arnie = { x: -10, face: 1, walking: true, anim: 0 };
    } else if (phase === 'showme') {
      g.cond.set(1); g.cond.charge = 1; this.arnie = { x: 66, face: 1, walking: false, anim: 0 };
      this.after(1.4, () => { g.audio.static(0.6); if (!g.audio.playSample('possession', { gain: 1 })) this.clipWait = 3; this.lamp = 0.5; }); // the radio comes on by itself: the player's own 10 s clip, under the rebuild
      this.after(2.6, () => this.say('ch5_night', () => { this.ready = true; this.prompt = 'HOLD {SELECT}: SHOW HIM'; }));
    }
  }
  toCard(lines, next, hold = 2.8) { const g = this.g; g.card = { lines, hold, next }; g.go('card'); }

  update(dt, input) {
    if (this.clipWait > 0) { this.clipWait -= dt; const g = this.g;
      if (g.audio.playSample('possession', { gain: 1 })) this.clipWait = 0; else if (this.clipWait <= 0) g.audio.play('radio'); }
    const g = this.g, D = g.dialogue, C = this.C;
    this.t += dt; this.pt += dt;
    this.fade = Math.max(0, this.fade - dt * 1.2); this.shake = Math.max(0, this.shake - dt); this.flash = Math.max(0, this.flash - dt);
    this.lamp = Math.max(0, this.lamp - dt); this.padT = Math.max(0, this.padT - dt);
    const due = this.timers.filter(x => x.at <= this.t); this.timers = this.timers.filter(x => x.at > this.t); due.forEach(x => x.fn());
    this.sparks = this.sparks.filter(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 140 * dt; return p.t < 0.3; });
    this.glints = this.glints.filter(p => (p.t += dt) < 0.35);
    for (const m of this.gang) { m.anim += dt * 1000; m.swing = Math.max(0, m.swing - dt); if (m.leaving) { m.x -= 60 * dt; if (m.x < -20) m.gone = true; } }
    this.arnie.anim += dt * 1000;
    if (input.pressed('start') && !input.locked && !D.open) { g.go('title'); return; }
    if (this.phase === 'wreck') this.updateWreck(dt, input);
    if (D.open) { D.update(dt, input); return; }
    if (this.phase === 'morning') this.updateMorning(dt, input);
    if (this.phase === 'showme') this.updateShowMe(dt, input);
  }

  // --- the wrecking: you are her ---
  updateWreck(dt, input) {
    const g = this.g, C = this.C;
    // her pad: every press shows, nothing answers. SELECT is the mend, and the mend is refused.
    if (!this.wrecking || g.dialogue.open) return;
    if (input.pressed('select')) { g.audio.sfx('denied'); this.padT = 1.4; this.padCap = 'NOT YET'; this.s.presses++; }
    if ((input.pressed('b') || input.pressed('up') || input.pressed('down')) && !this.watching) { g.audio.sfx('seize'); this.padT = 1.4; this.padCap = "SHE CAN'T MOVE"; }
    if (this.watching) {
      this.watchT += dt;
      const left = this.mem.findIndex(v => v < 1);
      if (input.pressed('left')) { this.look = Math.max(0, this.look - 1); g.audio.sfx('blip'); }
      if (input.pressed('right')) { this.look = Math.min(this.gang.length - 1, this.look + 1); g.audio.sfx('blip'); }
      if (input.held('a') && this.mem[this.look] < 1) {
        this.mem[this.look] = Math.min(1, this.mem[this.look] + dt / C.remember_secs);
        if (Math.floor(this.t * 6) !== Math.floor((this.t - dt) * 6)) g.audio.sfx('heart');
        if (this.mem[this.look] >= 1) { g.audio.sfx('lock'); this.flash = 0.08; this.named = { i: this.look, t: 1.6 }; this.s.remembered = this.gang.filter((m, i) => this.mem[i] >= 1).map(m => m.id); this.s.save(); }
      }
      // nudge once if the player stalls
      if (left >= 0 && this.watchT > 9 && !this.hinted && this.mem.every(v => v === 0)) { this.hinted = true; this.say('ch5_hint'); }
    }
    if (this.named) { this.named.t -= dt; if (this.named.t <= 0) this.named = null; }
    const allSeen = this.mem.every(v => v >= 1);
    if ((this.blow < C.blows.length || !allSeen) && this.t >= this.nextBlowAt) {
      // after the scripted blows they keep at her (she's already mangled) until she has every face
      const [who, amt, glass] = this.blow < C.blows.length ? C.blows[this.blow] : [this.blow % 4, 0, this.blow % 3 === 0 ? 'glass' : null], m = this.gang[who]; this.blow++;
      m.swing = 0.42; this.nextBlowAt = this.t + C.blow_gap;
      this.after(0.22, () => {
        g.cond.set(g.cond.damage + amt); g.audio.sfx('impact', 0.7); if (glass) g.audio.sfx('glass'); else g.audio.sfx('scrape');
        this.shake = 0.18; this.flash = glass ? 0.06 : 0;
        this.burst(m.x + m.face * 18, 166 + Math.random() * 14, glass ? 12 : 7, !!glass);
      });
    } else if (this.blow >= C.blows.length && allSeen && !this.lit && this.t >= this.nextBlowAt + 0.8) {
      this.lit = true; g.cond.set(1); this.lamp = 1.6; g.audio.sfx('lamps'); this.wrecking = false; this.watching = false; this.padT = 0;
      this.after(0.6, () => this.say('ch5_light', () => {
        this.gang.forEach((m, i) => this.after(i * 0.25, () => { m.leaving = true; m.face = -1; }));
        this.after(3.2, () => this.toCard(this.C.morning_card, () => { this.s.go('morning'); this.g.go('resurrection'); }));
      }));
    }
  }
  burst(x, y, n, glass) { for (let i = 0; i < n; i++) this.sparks.push({ x, y, vx: (Math.random() - 0.5) * 140, vy: -Math.random() * 100, t: 0, glass }); }

  updateMorning(dt) {
    const a = this.arnie;
    if (a.walking) { a.x += 40 * dt; if (a.x >= 58) { a.walking = false; this.say('ch5_morning', () => this.after(1.2, () => this.toCard(this.C.night2_card, () => { this.s.go('showme'); this.g.go('resurrection'); }, 3.2))); } }
  }

  // --- "show me": the player triggers the first mend ---
  updateShowMe(dt, input) {
    const g = this.g;
    if (this.finished) return;
    const holding = this.ready && input.held('select');
    if (!g.cond.regenActive) g.cond.charge = Math.min(1, g.cond.charge + dt * 0.5);   // never stranded mid-mend in this scene
    g.cond.update(dt, holding, 0);
    for (const e of g.cond.drain()) {
      if (e.type === 'regen_start') { g.audio.sfx('mend_start'); this.flash = 0.15; this.prompt = ''; }
      if (e.type === 'regen_frame') { g.audio.sfx('creak'); g.audio.sfx('groan', e.frame); this.shake = 0.2; this.burst(128 + (Math.random() * 80 - 40), 160 + Math.random() * 20, 6, false); }
      if (e.type === 'regen_interrupt') { g.audio.sfx('mend_stop'); this.prompt = 'HOLD {SELECT}: SHOW HIM'; }
      if (e.type === 'regen_complete') {
        g.audio.sfx('mend_done'); this.flash = 0.5; this.finished = true; this.prompt = ''; g.arnieLook = 'late';
        this.s.unlockRegen();
        this.after(1.4, () => this.say('ch5_done', () => this.after(1.4, () => {
          const s = this.s; s.done = true; s.go('end');
          g.card = { lines: this.C.end_card, portrait: 'arnie_transformed_portrait', hold: 9, next: () => g.startCh6(false) }; g.go('card');
        })));
      }
    }
    const mending = g.cond.regenActive;
    if (mending && Math.random() < dt * 30) this.glints.push({ x: 70 + Math.random() * 116, y: 140 + Math.random() * 46, t: 0 });
    this.letter += ((mending ? 1 : 0) - this.letter) * Math.min(1, dt * 5);
  }

  // --- drawing ---
  draw(gfx) {
    const g = this.g, c = gfx.ctx, A = g.assets, sc = this.sc;
    const sx = this.shake > 0 ? Math.round((Math.random() - 0.5) * 4) : 0;
    c.save(); c.translate(sx, 0);
    A.draw(c, 'garage_background', 0, 0, 0);
    const night = this.phase !== 'morning';
    if (night) c.drawImage(fadeLayer(this.phase === 'showme' && this.letter > 0.02 ? 13 + Math.round(this.letter * 2) : 12), 0, 0);
    if (night && this.phase === 'wreck') this.flashlights(c);
    // her own red under-glow, in the "show me" scene only
    const glow = this.phase === 'showme' ? Math.max(this.letter, this.finished ? 1 : 0.25) : 0;
    if (glow > 0.05) { c.fillStyle = '#6d1425'; for (let y = 182; y < 200; y++) for (let x = 40; x < 216; x++) { const e = Math.hypot((x - 128) / 90, (y - 190) / 9); if (e < 1 && bayer(x, y) < (1 - e) * 0.8 * glow) c.fillRect(x, y, 1, 1); } }
    const cf = g.cond.garageFrame(), jx = g.cond.regenActive ? Math.floor(this.t * 30) % 2 : 0;
    A.draw(c, cf.sheet, cf.frame, sc.carX + jx, sc.carGroundY);
    const lampOn = this.lamp > 0 && (this.lamp > 0.8 || Math.floor(this.t * 16) % 2) || (this.finished && Math.floor(this.t * 8) % 9);
    if (lampOn) {
      A.draw(c, 'christine_garage_lights', this.finished ? 0 : 2, sc.carX + jx, sc.carGroundY);
      // the one lamp they missed, blazing out of the wreck across the shop floor
      const lx = sc.carX + 60, ly = sc.carGroundY - 16;
      for (let x = lx; x < 256; x++) { const k = (x - lx) / (256 - lx), sp = 2 + k * 26;
        for (let y = Math.floor(ly - sp * 0.4); y < ly + sp; y++) if (bayer(x, y) < (1 - k) * 0.55) { c.fillStyle = k < 0.25 ? '#fff7d6' : '#d8d0a8'; c.fillRect(x, y, 1, 1); } }
    }
    for (const p of this.glints) A.draw(c, 'fx_glints', A.animFrame('fx_glints', 'twinkle', p.t * 1000), p.x, p.y);
    for (const p of this.sparks) { c.fillStyle = p.glass ? (p.t < 0.12 ? '#e6f4ff' : '#8ab0d0') : p.t < 0.1 ? '#fff3c2' : '#d0913a'; c.fillRect(Math.round(p.x), Math.round(p.y), p.glass ? 2 : 1, 1); }
    if (this.phase === 'wreck') for (const m of this.gang) if (!m.gone) this.drawThug(c, A, m);
    if (this.phase === 'morning') A.draw(c, 'darnell', A.animFrame('darnell', 'idle', this.t * 1000), 222, sc.walkY, { flip: true });
    if (this.phase !== 'wreck') {
      const a = this.arnie, wid = 'arnie_transformed';
      const wf = a.walking ? A.animFrame(wid, 'walk', a.anim) : this.phase === 'showme' && (g.cond.regenActive || this.finished) ? A.animFrame(wid, 'pose', a.anim) : A.animFrame(wid, 'idle', a.anim);
      A.draw(c, wid, wf, Math.round(a.x), sc.walkY, { flip: a.face < 0 });
    }
    c.restore();
    // letterbox and the stage label while she mends
    const lb = Math.round(this.letter * 22);
    if (lb) { c.fillStyle = '#07080f'; c.fillRect(0, 0, 256, lb); c.fillRect(0, 240 - lb, 256, lb); }
    if (this.letter > 0.6) {
      const f = g.cond.rebuildFrame();
      gfx.text('SHOW ME', 8, 6, '#ffab8a');
      gfx.text(A.get('christine_regeneration').frame_labels[f].toUpperCase(), 248, 6, '#e35042', { align: 'right' });
    }
    if (this.phase === 'wreck' && this.padT > 0) drawPad(gfx, g.input, 6, 6, this.t, this.padCap);
    if (this.phase === 'wreck' && this.watching) this.drawGaze(gfx);
    if (this.flash > 0) c.drawImage(fadeLayer(Math.round(this.flash * 30), '#fff3e2'), 0, 0);
    g.dialogue.draw(gfx);
    if (this.prompt && !g.dialogue.open) { const w = K(this.prompt).length * 6 + 12; gfx.frame(128 - w / 2, 214, w, 18); gfx.text(this.prompt, 128, 219, '#f3c66e', { align: 'center' }); }
    if (this.fade > 0) c.drawImage(fadeLayer(Math.round(this.fade * 16)), 0, 0);
  }
  // her attention: red corner brackets on the face she's watching, a memory bar over each head, and the name once it's hers
  drawGaze(gfx) {
    const c = gfx.ctx, y0 = this.sc.walkY;
    this.gang.forEach((m, i) => {
      if (m.gone) return;
      const x = Math.round(m.x), v = this.mem[i];
      if (v > 0) { c.fillStyle = '#1b0a0e'; c.fillRect(x - 9, y0 - 46, 18, 3); c.fillStyle = v >= 1 ? '#e35042' : '#ffab8a'; c.fillRect(x - 8, y0 - 45, Math.round(16 * v), 1); }
      if (i === this.look && !(v >= 1 && this.named?.i !== i)) {
        const k = Math.floor(this.t * 4) % 2, l = x - 12 - k, r = x + 11 + k, t = y0 - 42 - k, b = y0 + 2 + k;
        c.fillStyle = '#e35042';
        for (const [cx, cy, dx, dy] of [[l, t, 1, 1], [r, t, -1, 1], [l, b, 1, -1], [r, b, -1, -1]]) { c.fillRect(Math.min(cx, cx + dx * 4), cy, 5, 1); c.fillRect(cx, Math.min(cy, cy + dy * 4), 1, 5); }
      }
    });
    if (this.named) gfx.text(this.gang[this.named.i].name, 128, 24, '#e35042', { align: 'center' });
    const n = this.mem.filter(v => v >= 1).length;
    if (!this.g.dialogue.open) {
      const p = n < this.gang.length ? 'LEFT/RIGHT: LOOK   HOLD {A}: REMEMBER' : 'SHE HAS ALL OF THEM';
      const w = K(p).length * 6 + 12; gfx.frame(128 - w / 2, 214, w, 18); gfx.text(p, 128, 219, '#f3c66e', { align: 'center' });
      gfx.text(`REMEMBERED ${n}/${this.gang.length}`, 250, 6, '#e35042', { align: 'right' });
    }
  }
  // the gang's flashlights: two pale cones that wander over her
  flashlights(c) {
    for (const [i, m] of [[0, this.gang[0]], [1, this.gang[2]]]) {
      if (!m || m.gone) continue;
      const tx = 128 + Math.sin(this.t * 0.7 + i * 2) * 40, ty = 176 + Math.cos(this.t * 0.9 + i) * 5;
      for (let y = Math.round(ty - 14); y < ty + 14; y++) for (let x = Math.round(tx - 22); x < tx + 22; x++) { const e = Math.hypot((x - tx) / 22, (y - ty) / 14); if (e < 1 && bayer(x, y) < (1 - e) * 0.35) { c.fillStyle = '#d8d0a8'; c.fillRect(x, y, 1, 1); } }
    }
  }
  // a thug with his tool: raised overhead, then brought down onto her (the impact lands on the car, never on anyone)
  drawThug(c, A, m) {
    const sc = this.sc, x = Math.round(m.x), y = sc.walkY, anim = m.leaving ? 'walk' : m.swing > 0 ? 'interact' : 'idle';
    A.draw(c, m.id, A.animFrame(m.id, anim, m.swing > 0 ? (0.42 - m.swing) * 1000 : m.anim), x, y, { flip: m.face < 0 });
    if (m.leaving) return;
    const k = m.swing > 0 ? 1 - m.swing / 0.42 : 0;            // 0 raised .. 1 struck
    const ang = m.swing > 0 ? (-2.2 + k * 2.6) : -1.1;            // radians from horizontal, toward the car
    const hx = x + m.face * 5, hy = y - 20, len = m.tool === 'sledge' ? 15 : 12;
    const ex = hx + m.face * Math.cos(ang) * len, ey = hy + Math.sin(ang) * len;
    c.strokeStyle = m.tool === 'sledge' ? '#8a6a44' : '#8a8d94'; c.lineWidth = 1; c.beginPath(); c.moveTo(hx + 0.5, hy + 0.5); c.lineTo(ex + 0.5, ey + 0.5); c.stroke();
    c.fillStyle = m.tool === 'sledge' ? '#3a3e48' : '#c8c6bc'; c.fillRect(Math.round(ex) - (m.tool === 'sledge' ? 2 : 1), Math.round(ey) - 1, m.tool === 'sledge' ? 4 : 2, m.tool === 'sledge' ? 3 : 2);
  }
}
