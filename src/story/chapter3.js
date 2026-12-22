// Chapter 3, "A New Arnie". The same school lot as Chapter 1, seen from Dennis's side this time: the
// restored Fury rolls in and a different Arnie gets out. Control passes to Arnie for Leigh; when the player
// lets him keep quiet, the words come out of him anyway (the possession has moved from the car into him).
// Friday: an optional drive across town with Leigh, then the game, where Dennis sees them in the lot.
const KEY = 'christine.ch3';

export class Chapter3 {
  constructor(data, storage = globalThis.localStorage) { this.d = data; this.storage = storage; this.reset(); }
  reset() { this.beat = 'card'; this.herWords = false; this.routeTaken = false; this.jukes = 0; this.done = false; }
  static hasSave(storage = globalThis.localStorage) { try { const s = JSON.parse(storage?.getItem(KEY) || 'null'); return !!(s && !s.done && s.beat !== 'card'); } catch { return false; } }
  load() { try { Object.assign(this, JSON.parse(this.storage?.getItem(KEY) || '{}')); } catch {} return this; }
  save() { const { beat, herWords, routeTaken, jukes, done } = this; this.storage?.setItem(KEY, JSON.stringify({ beat, herWords, routeTaken, jukes, done })); }
  go(beat) { this.beat = beat; this.save(); }
  at(...b) { return b.includes(this.beat); }
  objective() {
    switch (this.beat) {
      case 'lot': return 'WAIT FOR ARNIE';
      case 'leigh': return 'TALK TO LEIGH';
      default: return '';
    }
  }
}

const walkOf = sc => ({ y: sc.walkY, min: sc.walkMin, max: sc.walkMax });
const CAR_X = 84, CAR_Y = 204;

export function lotStage(g, s) {
  const A = g.assets, C = s.d, sc0 = A.get('rockbridge_high').scene;
  let roll = null, talked = false, said = null, lamps = 0, lotArnieOut = false;
  return {
    id: 'ch3_lot', bg: 'rockbridge_high', music: null, walk: walkOf(sc0),
    player: { sprite: 'dennis', x: 196, face: -1 },
    actors: [
      { id: 'arnie', sprite: 'arnie_transformed', x: 112, face: 1, anim: 'idle', hidden: true },
      { id: 'leigh', sprite: 'leigh', x: 262, face: -1, anim: 'idle', hidden: true },
      { id: 'dennis', sprite: 'dennis', x: 196, face: -1, anim: 'idle', hidden: true }],
    drawBack: (gfx) => A.draw(gfx.ctx, 'dennis_car', 0, 206, 206),
    car: () => {
      const x = roll ? Math.round(-70 + (CAR_X + 70) * (1 - (1 - Math.min(1, roll.t / 3.2)) ** 2)) : CAR_X;
      const layers = lamps > 0 && (lamps > 0.6 || Math.floor(g.time * 14) % 2) ? [['christine_garage_lights', 0]] : [];
      return { sheet: 'christine_garage', frame: 2, x, y: CAR_Y, layers };
    },
    enter: sc => {
      s.go('lot'); roll = null; talked = false; said = null; lotArnieOut = false;
      sc.introDue = 0.6;
    },
    update: (dt, sc, input) => {
      const ar = sc.actors.arnie, le = sc.actors.leigh, dn = sc.actors.dennis;
      lamps = Math.max(0, lamps - dt);
      if (sc.introDue != null && (sc.introDue -= dt) <= 0) {
        sc.introDue = null;
        g.dialogue.say('ch3_wait', { onDone: () => { roll = { t: 0 }; g.audio.play('radio'); g.audio.engine(true, 30, 0.4, 0); } });
      }
      if (roll) {
        roll.t += dt; g.audio.engine(true, roll.t < 2.6 ? 34 : 0, roll.t < 2.4 ? 0.4 : 0, 0);
        if (roll.t > 3.2 && !roll.parked) { roll.parked = true; lamps = 0.9; g.audio.sfx('lamps'); }
        if (roll.t > 4.0 && !roll.out) {
          roll.out = true; g.audio.engine(false); g.audio.stopMusic(); g.audio.sfx('creak');
          ar.hidden = false; ar.x = 112; sc.walkTo(ar, 158, 30);
          ar.onArrive = () => { ar.face = 1; ar.anim = 'pose'; lotArnieOut = true; g.dialogue.say('ch3_arrive', { onDone: () => { roll = null; } }); };
        }
      }
      // the sale of Chapter 1, inverted: the cursor rests on silence and the words come out anyway
      const dl = g.dialogue;
      if (said && dl.open && dl.choice && !dl.queue.length && dl.shown >= dl.cur.text.length) {
        said.t += dt;
        if (!g.input.locked && dl.choiceIdx === 0 && (said.t > C.leigh_possession.linger || (input.rawHeld('a') && input.pressed('a')))) {
          said.her = true; sc.padCaption = 'HE SAYS IT ANYWAY'; g.audio.sfx('seize'); lamps = 2.5;
          let k = 0; g.input.lock(() => { k++; return k > 20 && k < 24 ? { right: true } : k > 55 && k < 58 ? { a: true } : {}; });
          g.input.apply();
        }
      }
      if (!le.hidden && le.target == null && s.at('leigh')) le.face = sc.player.x < le.x ? -1 : 1;
      if (!dn.hidden) dn.face = sc.player.x < dn.x ? -1 : 1;
      if (!ar.hidden && ar.target == null && ar.anim !== 'pose') ar.face = sc.player.x < ar.x ? -1 : 1;
    },
    lockWalk: () => !!roll,
    hotspots: sc => {
      const out = [], P = sc.player, ar = sc.actors.arnie, le = sc.actors.leigh;
      const dennisPlaying = P.sprite === 'dennis';
      if (dennisPlaying) {
        out.push({ id: 'doors', x0: 8, x1: 54, label: 'DOORS' });
        if (!ar.hidden && !roll) out.push({ id: 'arnie', x0: ar.x - 14, x1: ar.x + 14, label: 'TALK' });
        if (!roll && !ar.hidden) out.push({ id: 'car', x0: 30, x1: 140, label: 'LOOK' });
      } else {
        if (!le.hidden && le.target == null) out.push({ id: 'leigh', x0: le.x - 16, x1: le.x + 16, label: 'TALK' });
        out.push({ id: 'dennis', x0: sc.actors.dennis.x - 12, x1: sc.actors.dennis.x + 12, label: 'TALK' });
        out.push({ id: 'car', x0: 30, x1: 140, label: 'TOUCH' });
      }
      return out;
    },
    interact: (h, sc) => {
      const ar = sc.actors.arnie, le = sc.actors.leigh, dn = sc.actors.dennis, P = sc.player;
      if (h.id === 'doors') return g.dialogue.say('ch3_doors');
      if (h.id === 'car') return g.dialogue.say(P.sprite === 'dennis' ? 'ch3_car_dennis' : 'ch3_car_arnie', { variant: 'late' });
      if (h.id === 'dennis') return g.dialogue.say('ch3_dennis_after');
      if (h.id === 'arnie' && !talked) {
        talked = true;
        return g.dialogue.say('ch3_arnie', { variant: 'late', onDone: () => {
          le.hidden = false; le.x = 262; sc.walkTo(le, 118, 24);
          g.dialogue.say('ch3_leigh_walk', { variant: 'late', onDone: () => {
            // control passes to Arnie: Dennis stays where he stood
            dn.hidden = false; dn.x = P.x; ar.hidden = true;
            P.sprite = 'arnie_transformed'; P.x = ar.x; P.face = -1;
            s.go('leigh'); g.audio.sfx('confirm');
          } });
        } });
      }
      if (h.id === 'arnie') return g.dialogue.say('ch3_dennis_after');
      if (h.id === 'leigh') {
        if (!s.at('leigh')) return g.dialogue.say('ch3_leigh_after');
        said = { t: 0, her: false };
        return g.dialogue.say('ch3_leigh', { variant: 'late', choice: ['SAY NOTHING', 'ASK HER OUT'], onDone: () => {
          g.input.unlock(); s.herWords = said.her; said = null; s.go('friday');
          g.dialogue.say(s.herWords ? 'ch3_ask_her' : 'ch3_ask', { variant: 'late', onDone: () => sc.leave(() => g.ch3Friday(), 1.2) });
        } });
      }
    },
    objective: () => (roll ? '' : s.at('lot') && !talked && lotArnieOut ? 'TALK TO ARNIE' : s.at('lot') && talked ? '' : s.objective()),
  };
}

// the Friday drive across town: the night route, dry, Leigh riding along, the radio on by itself
export function routeDrive(g, s) {
  const R = s.d.route;
  return {
    banner: R.banner, objective: R.objective, goal: R.goal, lines: R.lines, hit: R.hit, end: R.end, dry: true,
    goalPrompt: '{A}: TO THE GAME', variant: 'late',
    onDone: () => { s.go('game'); g.card = { lines: s.d.kickoff_card, hold: 2.4, next: 'football' }; g.go('card'); },
  };
}
