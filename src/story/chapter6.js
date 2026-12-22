// Chapter 6, "Night Vengeance": progress state and the morning-after stage.
// beats: card -> alley (Moochie; scenes/hunt.js) -> station (Buddy, Rich, Vandenberg; scenes/vengeance.js, then the
//        burning chase in drive) -> junkins (Det. Rudolph Junkins questions Arnie by the car; a stage) -> end
// killed: ids from chapter5.json gang, struck off her list as she goes. Nothing is ever shown: white cuts only.
const KEY = 'christine.ch6';
export class Chapter6 {
  constructor(data, storage = globalThis.localStorage) { this.d = data; this.storage = storage; this.reset(); }
  reset() { this.beat = 'card'; this.killed = []; this.done = false; }
  static hasSave(storage = globalThis.localStorage) { try { const s = JSON.parse(storage?.getItem(KEY) || 'null'); return !!(s && !s.done && s.beat !== 'card'); } catch { return false; } }
  load() { try { Object.assign(this, JSON.parse(this.storage?.getItem(KEY) || '{}')); } catch {} return this; }
  save() { const { beat, killed, done } = this; this.storage?.setItem(KEY, JSON.stringify({ beat, killed, done })); }
  go(beat) { this.beat = beat; this.save(); }
  at(...b) { return b.includes(this.beat); }
  strike(...ids) { for (const id of ids) if (!this.killed.includes(id)) this.killed.push(id); this.save(); }
}

// Rockbridge High's lot, the morning after the station. Junkins is waiting by her. Talk to him; he asks to look at her;
// walk him to her and he finds nothing at all. When he's gone her lamps come on for a moment.
const CAR_X = 196, CAR_Y = 204;
export function junkinsStage(g, s) {
  const A = g.assets, sc0 = A.get('rockbridge_high').scene;
  let talked = false, looked = false, lamps = 0, gone = false;
  return {
    id: 'ch6_junkins', bg: 'rockbridge_high', music: null, walk: { y: sc0.walkY, min: sc0.walkMin, max: 150 },
    player: { sprite: 'arnie_transformed', x: 30, face: 1 },
    actors: [{ id: 'junkins', sprite: 'junkins', x: 118, face: -1, anim: 'idle' }],
    car: () => ({ sheet: 'christine_garage', frame: 2, x: CAR_X, y: CAR_Y,
      layers: lamps > 0 && (lamps > 0.5 || Math.floor(g.time * 14) % 2) ? [['christine_garage_lights', 0]] : [] }),
    enter: sc => { s.go('junkins'); talked = looked = gone = false; lamps = 0; sc.introDue = 0.6; },
    update: (dt, sc) => {
      lamps = Math.max(0, lamps - dt);
      if (sc.introDue != null && (sc.introDue -= dt) <= 0) { sc.introDue = null; g.dialogue.say('ch6_junkins_wait'); }
      const j = sc.actors.junkins;
      if (!gone && j.target == null && !(looked && !gone)) j.face = sc.player.x < j.x ? -1 : 1;
    },
    hotspots: sc => {
      const j = sc.actors.junkins, out = [];
      if (gone) return [{ id: 'car', x0: 120, x1: 150, label: 'DRIVE' }];
      if (!talked) out.push({ id: 'junkins', x0: j.x - 22, x1: j.x + 10, label: 'TALK' });
      else if (!looked) out.push({ id: 'car', x0: 120, x1: 150, label: 'SHOW HIM' });
      return out;
    },
    interact: (h, sc) => {
      const j = sc.actors.junkins;
      if (h.id === 'junkins') { talked = true; return g.dialogue.say('ch6_junkins', { variant: 'late', onDone: () => { sc.walkTo(j, 164, 26); } }); }
      if (h.id === 'car' && !gone) {
        looked = true; g.audio.sfx('creak');
        j.anim = 'interact';
        return g.dialogue.say('ch6_junkins_car', { variant: 'late', onDone: () => {
          sc.walkTo(j, -30, 34); gone = true;
          j.onArrive = () => { j.hidden = true; lamps = 1.2; g.audio.sfx('lamps'); g.dialogue.say('ch6_after_junkins', { variant: 'late', onDone: () => { lamps = 2.2; g.audio.sfx('lamps'); } }); };
        } });
      }
      if (h.id === 'car' && gone && sc.actors.junkins.hidden) {
        s.done = true; s.go('end');
        sc.leave(() => { g.card = { lines: s.d.end_card, portrait: 'junkins_portrait', hold: 9, next: () => g.startCh7(false) }; g.go('card'); }, 1.2);
      }
    },
    lockWalk: sc => sc.actors.junkins.target != null && gone,
    objective: () => (!talked ? 'TALK TO THE MAN BY HER' : !looked ? 'SHOW HIM THE CAR' : gone ? 'GET IN' : ''),
  };
}
