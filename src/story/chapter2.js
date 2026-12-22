// Chapter 2 story state: which beat we are on, parts found/installed, Arnie's look, save/restore.
// Pure data + rules; scenes ask it what to show and tell it what happened. Saved to localStorage.
const KEY = 'christine.ch2';

export class Chapter2 {
  constructor(data, storage = globalThis.localStorage) { this.d = data; this.storage = storage; this.reset(); }
  reset() { this.beat = 'card'; this.carrying = null; this.found = []; this.installed = []; this.tutorial = 0; this.done = false; }
  static hasSave(storage = globalThis.localStorage) { try { const s = JSON.parse(storage?.getItem(KEY) || 'null'); return !!(s && !s.done && s.beat !== 'card'); } catch { return false; } }
  load() { try { Object.assign(this, JSON.parse(this.storage?.getItem(KEY) || '{}')); } catch {} return this; }
  save() { const { beat, carrying, found, installed, tutorial, done } = this; this.storage?.setItem(KEY, JSON.stringify({ beat, carrying, found, installed, tutorial, done })); }
  go(beat) { this.beat = beat; this.save(); }
  at(...beats) { return beats.includes(this.beat); }

  // what the garage shows for the car (null = condition model decides: pristine after the night)
  get carStory() {
    if (this.at('card', 'arrive', 'garage_intro', 'find_parts', 'possession_garage')) {
      const last = this.d.parts.filter(p => this.installed.includes(p.id)).pop();
      return last ? last.car_after : 'neglected';
    }
    return null;
  }
  get arnieLook() { return this.installed.length >= 2 || this.at('overnight', 'morning', 'drive_tutorial', 'possession_drive', 'drive_free', 'end') ? 'mid' : 'early'; }
  partsLeft() { return this.d.parts.filter(p => !this.found.includes(p.id)); }
  pick(id) { if (this.carrying) return false; this.carrying = id; this.found.push(id); this.save(); return true; }
  install() {
    const p = this.d.parts.find(q => q.id === this.carrying); if (!p) return null;
    this.installed.push(p.id); this.carrying = null;
    if (this.installed.length >= this.d.parts.length) this.beat = 'possession_garage';
    this.save(); return p;
  }
  objective() {
    switch (this.beat) {
      case 'find_parts': {
        if (this.carrying) return `BRING THE ${this.d.parts.find(p => p.id === this.carrying).label} TO HER`;
        return `FIND PARTS ${this.installed.length}/${this.d.parts.length}`;
      }
      case 'morning': return 'TAKE HER OUT: THE DOOR';
      case 'drive_tutorial': return this.d.tutorial[this.tutorial]?.text || '';
      case 'drive_free': return 'DRIVE TO THE CITY LIMITS';
      default: return '';
    }
  }
}
