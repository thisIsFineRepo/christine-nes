// Chapter 8, "Darnell's - Final Showdown": save state. The scene itself is src/scenes/showdown.js.
//   beats: card -> in -> leigh -> loader -> finish -> end
const KEY = 'christine.ch8';
export class Chapter8 {
  constructor(data, storage = globalThis.localStorage) { this.d = data; this.storage = storage; this.reset(); }
  reset() { this.beat = 'card'; this.done = false; }
  static hasSave(storage = globalThis.localStorage) { try { const s = JSON.parse(storage?.getItem(KEY) || 'null'); return !!(s && !s.done && s.beat !== 'card'); } catch { return false; } }
  load() { try { Object.assign(this, JSON.parse(this.storage?.getItem(KEY) || '{}')); } catch {} return this; }
  save() { const { beat, done } = this; this.storage?.setItem(KEY, JSON.stringify({ beat, done })); }
  go(beat) { this.beat = beat; this.save(); }
  at(...b) { return b.includes(this.beat); }
}
