// Generic side-view walk-and-talk stage, driven entirely by a stage definition from a story module.
// The story supplies: bg, walk bounds, the player sprite, actors, props, the car, hotspots, interactions,
// per-frame logic and an objective line. This scene owns walking, prompts, dialogue, fades, the possession
// overlay and the HUD; it knows nothing about any particular chapter.
//
// def = { id, bg, music, walk: {y, min, max}, player: {sprite, x, face}, actors: [{id, sprite, x, y?, face, anim, hidden}],
//         car: {sheet, frame, x, y, layers: [[id, frame]]} | null, props: [{sheet, frame, x, y, glint, hidden}],
//         hotspots(scene) -> [{id, x0, x1, label}], interact(h, scene), update(dt, scene, input), enter(scene),
//         drawBack(gfx, scene), drawFront(gfx, scene), objective() -> string, lockWalk(scene) -> bool }
import { fadeLayer } from '../engine/gfx.js';
import { drawPad, drawPossessionFX } from '../ui/possession.js';

export class StageScene {
  constructor(game) { this.g = game; }
  enter() {
    const d = this.def = this.g.stageDef; this.t = 0; this.fade = 1; this.leaving = null; this.flash = 0; this.shake = 0;
    this.player = { x: d.player.x, face: d.player.face ?? 1, walking: false, anim: 0, interact: 0, sprite: d.player.sprite, hidden: false };
    this.actors = Object.fromEntries((d.actors || []).map(a => [a.id, { face: 1, anim: 'idle', ...a }]));
    this.prompt = null; this.padCaption = 'SHE HAS YOUR HANDS';
    if (d.music) this.g.audio.play(d.music); else this.g.audio.stopMusic();
    d.enter?.(this);
  }
  exit() { this.g.input.unlock(); this.g.audio.engine(false); }
  // fade to black, then run fn (scene changes happen there)
  leave(fn, dur = 0.8) { if (!this.leaving) this.leaving = { t: 0, fn, dur }; }
  walkTo(actor, x, speed = 40) { actor.target = x; actor.speed = speed; }
  hotspotNear() {
    const x = this.player.x;
    if (this.g.dialogue.open || this.leaving || this.g.input.locked) return null;
    return (this.def.hotspots?.(this) || []).find(h => x >= h.x0 && x <= h.x1) || null;
  }
  update(dt, input) {
    const g = this.g, d = this.def, P = this.player; this.t += dt;
    this.fade = Math.max(0, this.fade - dt * 1.6); this.flash = Math.max(0, this.flash - dt); this.shake = Math.max(0, this.shake - dt);
    if (this.leaving) { this.leaving.t += dt; if (this.leaving.t > this.leaving.dur) { const fn = this.leaving.fn; this.leaving = null; fn(); } return; }
    d.update?.(dt, this, input);
    if (this.g.scene !== this) return; // the story changed scene
    // scripted walkers (actors and, during a possession, the player)
    for (const a of [P, ...Object.values(this.actors)]) {
      if (a.target == null) continue;
      const dx = a.target - a.x;
      if (Math.abs(dx) < 1) { a.x = a.target; a.target = null; a.walking = false; a.anim = a.idleAnim || 'idle'; a.onArrive?.(); a.onArrive = null; continue; }
      a.x += Math.sign(dx) * Math.min(Math.abs(dx), (a.speed || 40) * dt); a.face = Math.sign(dx); a.walking = true; a.anim = 'walk';
    }
    if (d.lockWalk?.(this)) this.prompt = null;
    if (g.dialogue.open) { g.dialogue.update(dt, input); P.walking = P.target != null; }
    else if (P.target == null && !d.lockWalk?.(this)) {
      const ax = input.held('left') ? -1 : input.held('right') ? 1 : 0;
      P.walking = ax !== 0;
      if (P.walking) { P.x = Math.max(d.walk.min, Math.min(d.walk.max, P.x + ax * 52 * dt)); P.face = ax; }
      this.prompt = this.hotspotNear();
      if (this.prompt && input.pressed('a')) { P.interact = 0.36; d.interact(this.prompt, this); }
      if (input.pressed('start') && !input.locked) g.go('title');
    }
    P.anim += dt * 1000; P.interact = Math.max(0, P.interact - dt);
    for (const a of Object.values(this.actors)) a.t = (a.t || 0) + dt * 1000;
  }
  drawActor(c, A, a, sprite, anim, t) {
    if (a.hidden) return;
    A.draw(c, sprite, A.animFrame(sprite, anim, t), Math.round(a.x), a.y ?? this.def.walk.y, { flip: a.face < 0 });
  }
  draw(gfx) {
    const g = this.g, c = gfx.ctx, A = g.assets, d = this.def, P = this.player;
    c.save(); if (this.shake > 0) c.translate(Math.round((Math.random() - 0.5) * 3), 0);
    A.draw(c, d.bg, 0, 0, 0);
    d.drawBack?.(gfx, this);
    for (const p of d.props || []) {
      if (p.hidden?.()) continue;
      A.draw(c, p.sheet, typeof p.frame === 'string' ? A.get(p.sheet).frames[p.frame] : p.frame, p.x, p.y ?? d.walk.y);
      if (p.glint && Math.floor(this.t * 1.5 + p.x) % 3 === 0) A.draw(c, p.sheet, A.get(p.sheet).frames.glint, p.x + 3, (p.y ?? d.walk.y) - 6);
    }
    const car = typeof d.car === 'function' ? d.car(this) : d.car;
    if (car) { A.draw(c, car.sheet, car.frame, Math.round(car.x), car.y); for (const [id, f] of car.layers || []) A.draw(c, id, f, Math.round(car.x), car.y); }
    for (const a of Object.values(this.actors)) this.drawActor(c, A, a, a.sprite, a.anim, a.t || 0);
    if (!P.hidden) {
      const anim = P.interact > 0 ? 'interact' : P.walking ? 'walk' : P.pose ? 'pose' : 'idle';
      const tt = P.interact > 0 ? (0.36 - P.interact) * 1000 : P.anim;
      A.draw(c, P.sprite, A.animFrame(P.sprite, anim, tt), Math.round(P.x), d.walk.y, { flip: P.face < 0 });
    }
    d.drawFront?.(gfx, this);
    c.restore();
    if (this.flash > 0) c.drawImage(fadeLayer(Math.round(this.flash * 30), '#fff3e2'), 0, 0);
    g.dialogue.draw(gfx);
    if (g.input.locked) { drawPossessionFX(gfx, this.t, 0.8); drawPad(gfx, g.input, 6, 6, this.t, this.padCaption); }
    else if (!g.dialogue.open && !this.leaving) {
      if (this.prompt) gfx.text('{A}: ' + this.prompt.label, Math.max(30, Math.min(226, Math.round(P.x))), d.walk.y - 52, '#f3c66e', { align: 'center' });
      const obj = d.objective?.() || '';
      if (obj) { c.fillStyle = '#07080fcc'; c.fillRect(0, 0, obj.length * 6 + 8, 11); gfx.text(obj, 4, 2, '#f3c66e', { shadow: null }); }
    }
    const f = this.leaving ? Math.min(1, this.leaving.t / this.leaving.dur) : this.fade;
    if (f > 0) c.drawImage(fadeLayer(Math.round(f * 16)), 0, 0);
  }
}
