// Chapter / interstitial cards: black field, one piece of art, typed lines. A or START skips after a beat.
// Configure with game.card = { lines, next, art: { id, frame, x, y }, portrait, hold }.
import { fadeLayer } from '../engine/gfx.js';

export class CardScene {
  constructor(game) { this.g = game; }
  enter() { this.t = 0; this.c = this.g.card || { lines: [], next: 'title' }; this.leaving = 0; this.sel = 0; this.g.audio.stopMusic(); this.g.audio.sfx('lamps'); }
  update(dt, input) {
    this.t += dt;
    if (this.leaving) { this.leaving += dt; if (this.leaving > 0.6) { const n = this.c.next; typeof n === 'function' ? n() : this.g.go(n); } return; }
    if (this.c.choice) { // a two-way decision on the card: up/down, A to take it
      if (this.t < 1.2) return;
      if (input.pressed('up') || input.pressed('down') || input.pressed('select')) { this.sel = 1 - this.sel; this.g.audio.sfx('blip'); }
      if (input.pressed('a') || input.pressed('start')) { const i = this.sel; this.g.audio.sfx('confirm'); this.c.next = () => this.c.onChoose(i); this.leaving = 0.001; }
      return;
    }
    if ((this.t > 1.2 && (input.pressed('a') || input.pressed('start'))) || this.t > (this.c.hold || 5)) this.leaving = 0.001;
  }
  draw(gfx) {
    const c = gfx.ctx, A = this.g.assets;
    c.fillStyle = '#07080f'; c.fillRect(0, 0, 256, 240);
    if (this.c.art) A.draw(c, this.c.art.id, this.c.art.frame || 0, this.c.art.x, this.c.art.y);
    if (this.c.portrait) A.draw(c, this.c.portrait, 0, 96, 40);
    const chars = Math.floor(this.t * 30);
    let used = 0;
    this.c.lines.forEach((l, i) => {
      const s = l.slice(0, Math.max(0, chars - used)); used += l.length;
      gfx.text(s, 128, (this.c.portrait ? 120 : 64) + i * 14, i === 0 ? '#e35042' : i === 1 ? '#eee7d4' : '#b4c0c3', { align: 'center' });
    });
    if (this.c.choice && this.t > 1.2) this.c.choice.forEach((o, i) => gfx.text((i === this.sel ? '> ' : '  ') + o, 128, 160 + i * 14, i === this.sel ? '#e35042' : '#b4c0c3', { align: 'center' }));
    else if (this.t > 1.2 && Math.floor(this.t * 2) % 2) gfx.text('{A}: CONTINUE', 128, 222, '#344357', { align: 'center' });
    const f = this.t < 0.5 ? 1 - this.t / 0.5 : this.leaving ? Math.min(1, this.leaving / 0.6) : 0;
    if (f > 0) c.drawImage(fadeLayer(Math.round(f * 16)), 0, 0);
  }
}
