// Chapter 5, "The Resurrection": progress state (scene: src/scenes/resurrection.js).
// remembered: the faces she took in during the wreck (ids from chapter5.json gang); Chapter 6 hunts them
// beats: card -> wreck (the gang, at night) -> morning (Arnie finds her) -> showme (hold SELECT) -> end
const KEY = 'christine.ch5';
export const REGEN_KEY = 'christine.regen';   // set once she has shown him: regeneration is unlocked for the campaign
export class Chapter5 {
  constructor(data, storage = globalThis.localStorage) { this.d = data; this.storage = storage; this.reset(); }
  reset() { this.beat = 'card'; this.presses = 0; this.remembered = []; this.done = false; }
  static hasSave(storage = globalThis.localStorage) { try { const s = JSON.parse(storage?.getItem(KEY) || 'null'); return !!(s && !s.done && s.beat !== 'card'); } catch { return false; } }
  load() { try { Object.assign(this, JSON.parse(this.storage?.getItem(KEY) || '{}')); } catch {} return this; }
  save() { const { beat, presses, remembered, done } = this; this.storage?.setItem(KEY, JSON.stringify({ beat, presses, remembered, done })); }
  go(beat) { this.beat = beat; this.save(); }
  at(...b) { return b.includes(this.beat); }
  unlockRegen() { this.storage?.setItem(REGEN_KEY, '1'); }
  static regenUnlocked(storage = globalThis.localStorage) { return storage?.getItem(REGEN_KEY) === '1'; }
}
