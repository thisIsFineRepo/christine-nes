// Chapter 4, "Under the Drive-In Lights": progress state (the scene itself is src/scenes/drivein.js).
const KEY = 'christine.ch4';
export class Chapter4 {
  constructor(data, storage = globalThis.localStorage) { this.d = data; this.storage = storage; this.reset(); }
  reset() { this.beat = 'card'; this.reply = -1; this.tugs = 0; this.done = false; }
  static hasSave(storage = globalThis.localStorage) { try { const s = JSON.parse(storage?.getItem(KEY) || 'null'); return !!(s && !s.done && s.beat !== 'card'); } catch { return false; } }
  load() { try { Object.assign(this, JSON.parse(this.storage?.getItem(KEY) || '{}')); } catch {} return this; }
  save() { const { beat, reply, tugs, done } = this; this.storage?.setItem(KEY, JSON.stringify({ beat, reply, tugs, done })); }
  go(beat) { this.beat = beat; this.save(); }
  at(...b) { return b.includes(this.beat); }
  // beats: card -> cabin (both of them, the talk) -> alone (Leigh, the glow, the choke, the locks)
  //        -> outside (Arnie runs back, the handle, the plea) -> after (in the rain) -> end
}
