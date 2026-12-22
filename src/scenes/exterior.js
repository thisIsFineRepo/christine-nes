// Chapter 2 opening: dusk at Darnell's. The neglected Fury limps into the yard, coughing smoke, and dies
// at the bay door; Arnie gets out; Darnell sizes it up. Scripted on a timeline; A skips the walk-in.
import { fadeLayer } from '../engine/gfx.js';

const ROLL = 4.2; // seconds for the car to coast in

export class ExteriorScene {
  constructor(game) { this.g = game; }
  enter() {
    this.t = 0; this.puffs = []; this.talked = false; this.leaving = 0; this.carX = -70; this.arnieOut = false;
    this.g.audio.stopMusic(); this.g.audio.engine(true, 30, 0.6, 0.9);
  }
  exit() { this.g.audio.engine(false); }
  update(dt, input) {
    const g = this.g; this.t += dt;
    if (this.leaving) { this.leaving += dt; if (this.leaving > 0.8) { g.story.go('garage_intro'); g.go('garage'); } return; }
    if (g.dialogue.open) { g.dialogue.update(dt, input); return; }
    if (this.t < ROLL && (input.pressed('a') || input.pressed('start'))) this.t = ROLL;
    const k = Math.min(1, this.t / ROLL), ease = 1 - (1 - k) * (1 - k);
    this.carX = -70 + ease * 166;
    if (this.t < ROLL) {
      g.audio.engine(true, 60 * (1 - k), k < 0.85 ? 0.5 : 0, 0.95);
      if (Math.random() < dt * 9) this.puffs.push({ x: this.carX - 58, y: 196, t: 0, vx: -8 - Math.random() * 10 });
      if (Math.random() < dt * 1.5) { g.audio.sfx('impact', 0.15); this.puffs.push({ x: this.carX - 60, y: 196, t: 0, vx: -20, big: 1 }); } // backfire
    } else if (!this.arnieOut) { this.arnieOut = true; g.audio.engine(false); g.audio.sfx('lamps'); }
    else if (!this.talked && this.t > ROLL + 0.6) {
      this.talked = true;
      g.dialogue.say('ch2_arrive', { variant: 'early', onDone: () => { this.leaving = 0.001; } });
    }
    this.puffs = this.puffs.filter(p => { p.t += dt; p.x += p.vx * dt; p.y -= 10 * dt; return p.t < 1.4; });
  }
  draw(gfx) {
    const g = this.g, c = gfx.ctx, A = g.assets, sc = A.get('darnells_exterior').scene;
    A.draw(c, 'darnells_exterior', 0, 0, 0);
    // Darnell waits in the bay mouth, Arnie climbs out once she dies
    A.draw(c, 'darnell', A.animFrame('darnell', 'idle', this.t * 1000), sc.bayX, sc.groundY, { flip: true });
    for (const p of this.puffs) {
      const r = Math.round(2 + p.t * 4 + (p.big ? 3 : 0));
      c.fillStyle = p.t < 0.2 && p.big ? '#f3c66e' : p.t < 0.5 ? '#637283' : '#344357';
      for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r && ((x + y + Math.floor(p.t * 10)) & 1)) c.fillRect(Math.round(p.x + x), Math.round(p.y + y), 1, 1);
    }
    const jx = this.t < ROLL ? Math.round(Math.sin(this.t * 40) * 0.6) : 0;
    A.draw(c, 'christine_garage', 0, Math.round(this.carX), sc.groundY + jx);
    if (this.arnieOut) A.draw(c, 'arnie_early', A.animFrame('arnie_early', 'idle', this.t * 1000), Math.round(this.carX) + 30, sc.groundY + 1);
    if (this.t < 2.5) gfx.text("DARNELL'S AUTO WRECKING", 128, 12, '#eee7d4', { align: 'center' });
    g.dialogue.draw(gfx);
    const f = this.t < 0.8 ? 1 - this.t / 0.8 : this.leaving ? Math.min(1, this.leaving / 0.8) : 0;
    if (f > 0) c.drawImage(fadeLayer(Math.round(f * 16)), 0, 0);
  }
}
