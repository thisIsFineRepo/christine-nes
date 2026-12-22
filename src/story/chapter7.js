// Chapter 7, "The Last Ride": progress state, the ride's drive definition and two stages.
// beats: card -> ride (New Year's Eve; Arnie drives Dennis home and twice she takes the wheel) -> den (Darnell;
//        scenes/den.js) -> morning (Junkins at Darnell's, Dennis investigating) -> lebay (Dennis and Leigh hear the
//        car's history and make the plan) -> end
const KEY = 'christine.ch7';
export class Chapter7 {
  constructor(data, storage = globalThis.localStorage) { this.d = data; this.storage = storage; this.reset(); }
  reset() { this.beat = 'card'; this.told = false; this.done = false; }
  static hasSave(storage = globalThis.localStorage) { try { const s = JSON.parse(storage?.getItem(KEY) || 'null'); return !!(s && !s.done && s.beat !== 'card'); } catch { return false; } }
  load() { try { Object.assign(this, JSON.parse(this.storage?.getItem(KEY) || '{}')); } catch {} return this; }
  save() { const { beat, told, done } = this; this.storage?.setItem(KEY, JSON.stringify({ beat, told, done })); }
  go(beat) { this.beat = beat; this.save(); }
  at(...b) { return b.includes(this.beat); }
}

// The last ride: Arnie at the wheel (you), Dennis beside him. Twice she takes it from you (def.seize).
export function rideDrive(g, s) {
  const R = s.d.ride;
  return {
    banner: R.banner, objective: R.objective, goal: R.goal, lines: R.lines, hit: R.hit, end: R.end, dry: true, variant: 'late',
    seize: R.seize.map(z => ({ ...z })), goalPrompt: '{A}: LET HIM OUT',
    onDone: () => { s.go('den'); g.card = { lines: s.d.den_card, hold: 3, next: 'den' }; g.go('card'); },
  };
}

// The morning after, at Darnell's Auto Wrecking: police tape, Junkins, her tracks into bay twenty. You are Dennis.
export function morningStage(g, s) {
  const A = g.assets, sc0 = A.get('darnells_exterior').scene;
  let talked = false, tracks = false, bay = false, leighIn = false;
  return {
    id: 'ch7_morning', bg: 'darnells_exterior', music: null, walk: { y: sc0.groundY + 2, min: 8, max: 236 },
    player: { sprite: 'dennis', x: 24, face: 1 },
    actors: [{ id: 'junkins', sprite: 'junkins', x: 112, face: -1, anim: 'idle' }, { id: 'leigh', sprite: 'leigh', x: -30, face: 1, anim: 'idle', hidden: true }],
    car: null,
    drawBack: gfx => {   // police tape across the yard, on two sawhorses
      const c = gfx.ctx; for (const x of [140, 232]) { c.fillStyle = '#c8c6bc'; c.fillRect(x, 188, 2, 18); c.fillRect(x - 5, 188, 12, 2); }
      for (let x = 140; x < 234; x++) { const y = 190 + Math.round(Math.sin((x - 140) / 94 * Math.PI) * 3); c.fillStyle = (x >> 2) & 1 ? '#f3c66e' : '#14161c'; c.fillRect(x, y, 1, 2); }
    },
    enter: sc => { s.go('morning'); talked = tracks = bay = leighIn = false; },
    update: (dt, sc) => {
      const j = sc.actors.junkins; if (j.target == null) j.face = sc.player.x < j.x ? -1 : 1;
      if (talked && tracks && !leighIn && !g.dialogue.open) {
        leighIn = true; const le = sc.actors.leigh; le.hidden = false; le.x = -20; sc.walkTo(le, sc.player.x - 26, 40);
        le.onArrive = () => { le.face = 1; g.dialogue.say('ch7_leigh_comes', { onDone: () => sc.leave(() => g.startCh7Lebay(), 1.2) }); };
      }
    },
    hotspots: sc => {
      const j = sc.actors.junkins, out = [];
      if (leighIn) return out;
      out.push({ id: 'junkins', x0: j.x - 22, x1: j.x + 14, label: talked ? 'TALK' : 'TALK' });
      out.push({ id: 'tracks', x0: 150, x1: 182, label: 'LOOK' });
      if (tracks) out.push({ id: 'bay', x0: 196, x1: 236, label: 'LISTEN' });
      return out;
    },
    interact: (h) => {
      if (h.id === 'junkins') {
        if (talked) return g.dialogue.say(s.told ? 'ch7_junkins_tell' : 'ch7_junkins_quiet');
        return g.dialogue.say('ch7_junkins', { choice: ['TELL HIM', 'SAY NOTHING'], onDone: i => {
          talked = true; s.told = i === 0; s.save(); g.dialogue.say(s.told ? 'ch7_junkins_tell' : 'ch7_junkins_quiet');
        } });
      }
      if (h.id === 'tracks') { tracks = true; return g.dialogue.say('ch7_tracks'); }
      if (h.id === 'bay') { bay = true; g.audio.static(0.3); return g.dialogue.say('ch7_bay'); }
    },
    lockWalk: () => leighIn,
    objective: () => (leighIn ? '' : !talked ? 'TALK TO JUNKINS' : !tracks ? 'LOOK AROUND THE YARD' : ''),
  };
}

// LeBay's yard, that afternoon: Dennis and Leigh. He tells them about Roland's family. They make the plan.
export function lebayStage7(g, s) {
  const A = g.assets, sc0 = A.get('lebay_yard').scene;
  let heard = false, looked = false;
  return {
    id: 'ch7_lebay', bg: 'lebay_yard', music: null, walk: { y: sc0.walkY, min: sc0.walkMin, max: sc0.walkMax },
    player: { sprite: 'dennis', x: 40, face: 1 },
    actors: [{ id: 'leigh', sprite: 'leigh', x: 66, face: 1, anim: 'idle' }, { id: 'lebay', sprite: 'lebay', x: sc0.doorX, face: -1, anim: 'idle' }],
    car: null,
    enter: () => { s.go('lebay'); heard = looked = false; },
    update: (dt, sc) => { const le = sc.actors.leigh; if (le.target == null) le.face = sc.player.x < le.x ? -1 : 1; },
    hotspots: sc => {
      const lb = sc.actors.lebay, le = sc.actors.leigh, out = [];
      out.push({ id: 'lebay', x0: lb.x - 24, x1: lb.x + 8, label: 'TALK' });
      out.push({ id: 'spot', x0: sc0.carX - 10, x1: sc0.carX + 30, label: 'LOOK' });
      if (heard && looked) out.push({ id: 'leigh', x0: le.x - 16, x1: le.x + 16, label: 'TALK' });
      return out;
    },
    interact: (h, sc) => {
      if (h.id === 'lebay') { heard = true; return g.dialogue.say('ch7_lebay'); }
      if (h.id === 'spot') { looked = true; return g.dialogue.say('ch7_lebay_garage'); }
      if (h.id === 'leigh') {
        return g.dialogue.say('ch7_plan', { onDone: () => {
          s.done = true; s.go('end');
          sc.leave(() => { g.card = { lines: s.d.end_card, portrait: 'leigh_portrait', hold: 9, next: () => g.startCh8(false) }; g.go('card'); }, 1.2);
        } });
      }
    },
    objective: () => (!heard ? 'HEAR LEBAY OUT' : !looked ? 'LOOK WHERE SHE SAT' : 'TALK TO LEIGH'),
  };
}
