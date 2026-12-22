// Typewriter dialogue with portraits. Lines come from assets/data/dialogue.json.
export class Dialogue {
  constructor(game) { this.g = game; this.queue = []; this.cur = null; this.shown = 0; this.t = 0; this.onDone = null; this.choice = null; }
  get open() { return !!this.cur; }
  say(key, { variant = 'early', onDone = null, choice = null } = {}) {
    const lines = this.g.assets.data.dialogue.lines[key]; if (!lines) return;
    this.queue = lines.map(([who, text]) => ({ who, text, variant }));
    this.onDone = onDone; this.choice = choice; this.choiceIdx = 0;
    this.next();
  }
  next() { this.cur = this.queue.shift() || null; this.shown = 0; this.t = 0; if (!this.cur) { const f = this.onDone; this.onDone = null; f && f(this.choice ? this.choiceIdx : null); this.choice = null; } }
  update(dt, input) {
    if (!this.cur) return;
    this.t += dt;
    const target = Math.min(this.cur.text.length, Math.floor(this.t * 42));
    if (target > this.shown) { this.shown = target; if (this.shown % 2) this.g.audio.sfx('type'); }
    const full = this.shown >= this.cur.text.length;
    if (full && this.choice && !this.queue.length) {
      if (input.pressed('left') || input.pressed('right') || input.pressed('up') || input.pressed('down')) { this.choiceIdx = 1 - this.choiceIdx; this.g.audio.sfx('blip'); }
    }
    if (input.pressed('a') || input.pressed('start')) {
      if (!full) this.shown = this.cur.text.length, this.t = 99;
      else { this.g.audio.sfx('blip'); this.next(); }
    }
  }
  draw(gfx) {
    if (!this.cur) return;
    const spk = this.g.assets.data.dialogue.speakers[this.cur.who] || {};
    let pid = spk.portrait; if (pid && typeof pid === 'object') pid = pid[this.cur.variant];
    const x = 4, y = this.top ? 4 : 170, w = 248, h = 66;   // top: for scenes whose action is on the ground line
    gfx.frame(x, y, w, h);
    let tx = x + 10;
    if (pid) { this.g.assets.draw(gfx.ctx, pid, 0, x + 3, y + 1); tx = x + 74; }
    if (spk.name) gfx.text(spk.name, tx, y + 7, '#f3c66e');
    // word-wrap to the text column
    const maxChars = Math.floor((x + w - 8 - tx) / 6);
    const words = this.cur.text.slice(0, this.shown).split(' ');
    const lines = []; let line = '';
    for (const wd of words) { if ((line + ' ' + wd).trim().length > maxChars) { lines.push(line); line = wd; } else line = (line + ' ' + wd).trim(); }
    lines.push(line);
    lines.slice(0, 5).forEach((l, i) => gfx.text(l, tx, y + (spk.name ? 18 : 10) + i * 9, '#e6edf2'));
    const full = this.shown >= this.cur.text.length;
    if (full && this.choice && !this.queue.length) {
      let cx = tx; this.choice.forEach((c, i) => { const x0 = cx; cx += (c.length + 4) * 6; gfx.text((i === this.choiceIdx ? '> ' : '  ') + c, x0, y + h - 14, i === this.choiceIdx ? '#97e4d3' : '#8592a8'); });
    } else if (full && Math.floor(this.g.time * 3) % 2) gfx.text('*', x + w - 14, y + h - 13, '#97e4d3');
  }
}
