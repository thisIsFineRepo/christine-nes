// Chapter 1, "The Girl With Four Headlights": Rockbridge High's lot, then George LeBay's yard.
// State (beats, what Arnie has looked at, parts, crank attempts) is pure and saved; the stage definitions
// below plug that state into the generic StageScene. Two possessions: the sale (she moves the cursor to
// BUY HER and confirms it) and the start (she turns over the moment the player's key is refused).
const KEY = 'christine.ch1';

export class Chapter1 {
  constructor(data, storage = globalThis.localStorage) { this.d = data; this.storage = storage; this.reset(); }
  reset() { this.beat = 'card'; this.looked = []; this.found = []; this.fitted = []; this.carrying = null; this.attempts = 0; this.herChoice = false; this.done = false; }
  static hasSave(storage = globalThis.localStorage) { try { const s = JSON.parse(storage?.getItem(KEY) || 'null'); return !!(s && !s.done && s.beat !== 'card'); } catch { return false; } }
  load() { try { Object.assign(this, JSON.parse(this.storage?.getItem(KEY) || '{}')); } catch {} return this; }
  save() { const { beat, looked, found, fitted, carrying, attempts, herChoice, done } = this; this.storage?.setItem(KEY, JSON.stringify({ beat, looked, found, fitted, carrying, attempts, herChoice, done })); }
  go(beat) { this.beat = beat; this.save(); }
  at(...b) { return b.includes(this.beat); }
  look(id) { if (!this.looked.includes(id)) this.looked.push(id); if (this.at('inspect') && this.looked.length >= this.d.inspect_needed) this.beat = 'lebay'; this.save(); }
  pick(id) { if (this.carrying || this.found.includes(id)) return false; this.carrying = id; this.found.push(id); this.save(); return true; }
  fit() { const p = this.d.parts.find(q => q.id === this.carrying); if (!p) return null; this.fitted.push(p.id); this.carrying = null; if (this.fitted.length >= this.d.parts.length) this.beat = 'start'; this.save(); return p; }
  objective() {
    switch (this.beat) {
      case 'school': return 'FIND DENNIS IN THE LOT';
      case 'inspect': return `LOOK HER OVER ${Math.min(this.looked.length, this.d.inspect_needed)}/${this.d.inspect_needed}`;
      case 'lebay': return 'TALK TO THE OLD MAN';
      case 'running': return this.carrying ? `BRING THE ${this.d.parts.find(p => p.id === this.carrying).label} TO HER` : `GET HER RUNNING ${this.fitted.length}/${this.d.parts.length}`;
      case 'start': return 'START HER';
      default: return '';
    }
  }
}

// ---------------- stage definitions ----------------
const walkOf = sc => ({ y: sc.walkY, min: sc.walkMin, max: sc.walkMax });
export function schoolStage(g, s) {
  return {
    id: 'school', bg: 'rockbridge_high', music: null, walk: walkOf(g.assets.get('rockbridge_high').scene),
    player: { sprite: 'arnie_early', x: 36, face: 1 },
    actors: [{ id: 'dennis', sprite: 'dennis', x: 150, face: 1, anim: 'idle' }],
    drawBack: (gfx) => g.assets.draw(gfx.ctx, 'dennis_car', 0, 206, 206),
    enter: sc => { if (s.at('card', 'school')) { s.go('school'); sc.introDue = 0.8; } },
    update: (dt, sc) => {
      if (sc.introDue != null && (sc.introDue -= dt) <= 0) { sc.introDue = null; g.dialogue.say('ch1_school_open', { variant: 'early' }); }
      sc.actors.dennis.face = sc.player.x < sc.actors.dennis.x ? -1 : 1;
    },
    hotspots: () => [
      { id: 'doors', x0: 8, x1: 54, label: 'DOORS' }, { id: 'sign', x0: 60, x1: 110, label: 'LOOK' },
      { id: 'dennis', x0: 136, x1: 164, label: 'TALK' }, { id: 'dcar', x0: 170, x1: 248, label: 'CAR' }],
    interact: (h, sc) => {
      if (h.id === 'doors') g.dialogue.say('ch1_doors');
      if (h.id === 'sign') g.dialogue.say('ch1_sign');
      if (h.id === 'dcar') g.dialogue.say('ch1_dcar_early');
      if (h.id === 'dennis') g.dialogue.say('ch1_dennis', { onDone: () => sc.leave(() => { s.go('arrive'); g.card = { lines: s.d.ride_card, next: () => g.playStage('lebay'), hold: 2.4 }; g.go('card'); }) });
    },
    objective: () => s.objective(),
  };
}

export function lebayStage(g, s) {
  const A = g.assets, sc0 = A.get('lebay_yard').scene, C = s.d;
  const partAt = id => C.parts.find(p => p.id === id);
  let carRoll = null;   // Dennis's car arriving
  let crank = null;     // the starter minigame
  let sale = null;      // the possessed choice
  const alive = () => s.at('end') || (crank && crank.caught);
  return {
    id: 'lebay', bg: 'lebay_yard', music: null, walk: walkOf(sc0),
    player: { sprite: 'arnie_early', x: 112, face: 1 },
    actors: [
      { id: 'dennis', sprite: 'dennis', x: 92, face: 1, anim: 'idle' },
      { id: 'lebay', sprite: 'lebay', x: sc0.doorX, face: -1, anim: 'idle', hidden: true, idleAnim: 'idle' }],
    car: () => {
      const layers = [];
      if (!s.at('running', 'start', 'end')) layers.push(['christine_for_sale', 0]); // the card comes down once she's sold
      if (alive() && Math.floor(g.time * 7) % 9) layers.push(['christine_garage_lights', 1]);
      return { sheet: 'christine_garage', frame: 0, x: sc0.carX + (crank?.shudder ? Math.round(Math.sin(g.time * 70)) : 0), y: sc0.carGroundY, layers };
    },
    props: [{ sheet: 'ch1_props', frame: 'gas', x: partAt('gas').x, glint: true, hidden: () => !s.at('running') || s.found.includes('gas') }],
    enter: sc => {
      if (s.at('arrive')) { carRoll = { t: 0 }; sc.player.hidden = true; sc.actors.dennis.hidden = true; g.audio.engine(true, 40, 0.4, 0); }
      if (s.at('running', 'start', 'end')) { sc.actors.lebay.hidden = false; sc.actors.lebay.x = 128; }
      if (s.at('start') && s.attempts > C.crank.failures) s.attempts = C.crank.failures;
    },
    drawBack: (gfx) => {
      const x = carRoll ? Math.round(-60 + Math.min(1, carRoll.t / 2.4) ** 0.5 * 104) : 44;
      A.draw(gfx.ctx, 'dennis_car', 0, x, sc0.carGroundY + 2);
    },
    drawFront: (gfx, sc) => {
      const c = gfx.ctx;
      if (crank && !crank.caught) {
        gfx.text(g.input.locked ? 'THE KEY WON\'T TURN BACK' : 'HOLD {A}: CRANK', 128, 40, g.input.locked ? '#e35042' : '#f3c66e', { align: 'center' });
        c.fillStyle = '#07080f'; c.fillRect(96, 50, 64, 6); c.fillStyle = '#344357'; c.fillRect(97, 51, 62, 4);
        c.fillStyle = crank.v > C.crank.seize_at && s.attempts >= C.crank.failures ? '#e35042' : '#f3c66e'; c.fillRect(97, 51, Math.round(62 * Math.min(1, crank.v)), 4);
      }
      if (s.carrying) { const p = partAt(s.carrying); A.draw(c, 'ch1_props', A.get('ch1_props').frames[p.frame], Math.round(sc.player.x) + sc.player.face * 6, sc0.walkY - 16); }
    },
    update: (dt, sc, input) => {
      const L = sc.actors.lebay, D = sc.actors.dennis;
      // arrival: Dennis's car rolls in and brakes hard
      if (carRoll) {
        carRoll.t += dt; g.audio.engine(true, carRoll.t < 2.0 ? 40 : 0, carRoll.t < 1.6 ? 0.4 : 0, 0);
        if (carRoll.t > 2.4 && !carRoll.done) { carRoll.done = true; g.audio.sfx('skid', 0.7); g.audio.engine(false); sc.player.hidden = false; D.hidden = false; g.dialogue.say('ch1_spot', { onDone: () => { s.go('inspect'); carRoll = null; } }); }
      }
      // LeBay comes out once Arnie has looked her over
      if (s.at('lebay') && L.hidden && !g.dialogue.open) { L.hidden = false; sc.walkTo(L, 128, 18); L.onArrive = () => g.dialogue.say('ch1_lebay_out'); g.audio.sfx('creak'); }
      if (!L.hidden && L.target == null) L.face = sc.player.x < L.x ? -1 : 1;
      if (!D.hidden && D.target == null) D.face = sc.player.x < D.x ? -1 : 1;
      // the sale: if the cursor sits on WALK AWAY (or he tries to confirm it), she takes the pad
      const dl = g.dialogue;
      if (sale && dl.open && dl.choice && !dl.queue.length && dl.shown >= dl.cur.text.length) {
        sale.t += dt;
        if (!g.input.locked && dl.choiceIdx === 0 && (sale.t > C.sale_possession.linger || (input.rawHeld('a') && input.pressed('a')))) {
          sale.her = true; sc.padCaption = 'SHE CHOOSES'; g.audio.sfx('seize');
          let k = 0; g.input.lock(() => { k++; return k > 20 && k < 24 ? { right: true } : k > 55 && k < 58 ? { a: true } : {}; });
          g.input.apply(); g.audio.static(0.4);
        }
      }
      // the starter
      if (crank) {
        if (crank.caught) {
          crank.t += dt; g.audio.engine(true, 6, 0.25, 0.9);
          if (crank.t > 2.6 && !crank.talked) { crank.talked = true; g.input.unlock(); crank.shudder = false; sc.player.hidden = false; sc.player.x = 150; sc.player.face = -1; g.dialogue.say('ch1_alive', { onDone: () => finish(sc) }); }
          return;
        }
        const herTurn = s.attempts >= C.crank.failures && crank.v > C.crank.seize_at;
        if (herTurn && !g.input.locked) { sc.padCaption = 'SHE TURNS HERSELF OVER'; g.audio.sfx('seize'); g.input.lock(() => ({})); g.input.apply(); crank.her = 0; }
        if (g.input.locked) {
          crank.her += dt; crank.v = Math.min(1, crank.v + dt * 0.5); crank.shudder = true;
          if (Math.random() < dt * 8) g.audio.sfx('groan', 2);
          if (crank.her > C.crank.catch_after) {
            crank.caught = true; crank.t = 0; sc.flash = 0.35; sc.shake = 0.4; g.audio.sfx('impact', 0.5); g.audio.sfx('lamps'); g.audio.static(0.6); g.audio.play('radio'); s.go('end');
          }
          return;
        }
        if (input.held('a')) { crank.v += dt / C.crank.fill; crank.shudder = true; if (Math.random() < dt * 10) g.audio.sfx('scrape'); g.audio.engine(true, 4, 1, 1); }
        else { crank.shudder = false; g.audio.engine(false); if (crank.v > 0.15) crank.v = Math.max(0, crank.v - dt * 0.8); }
        if (crank.v >= 1) { crank.v = 0; s.attempts++; s.save(); crank.shudder = false; g.audio.engine(false); g.audio.sfx('denied'); g.dialogue.say('ch1_crank_fail'); }
      }
    },
    lockWalk: () => !!crank,
    hotspots: sc => {
      const out = [], x = sc.player.x, L = sc.actors.lebay;
      if (!L.hidden && L.target == null && Math.abs(x - L.x) < 12) out.push({ id: 'lebay', x0: L.x - 12, x1: L.x + 12, label: 'TALK' });
      if (s.at('running') && !s.found.includes('gas')) out.push({ id: 'gas', x0: partAt('gas').x - 8, x1: partAt('gas').x + 8, label: 'PICK UP' });
      if (s.at('running') && !s.found.includes('cables')) out.push({ id: 'dcar', x0: 8, x1: 58, label: 'TRUNK' });
      out.push({ id: 'dennis', x0: sc.actors.dennis.x - 10, x1: sc.actors.dennis.x + 10, label: 'TALK' });
      if (s.at('inspect', 'lebay')) for (const i of C.inspect) out.push({ ...i, id: 'look:' + i.id });
      if (s.at('running')) out.push({ id: 'fit', x0: 120, x1: 236, label: s.carrying ? 'FIT IT' : 'INSPECT' });
      if (s.at('start')) out.push({ id: 'crank', x0: 150, x1: 236, label: 'START HER' });
      return out;
    },
    interact: (h, sc) => {
      if (h.id.startsWith('look:')) { const i = C.inspect.find(q => 'look:' + q.id === h.id); if (i.id === 'radio') g.audio.static(0.3); g.dialogue.say(i.say, { onDone: () => s.look(i.id) }); return; }
      if (h.id === 'dennis') return g.dialogue.say(s.at('running', 'start') && !s.found.includes('cables') ? 'ch1_dcar_cables' : s.at('end') ? 'ch1_dennis_after' : 'ch1_dennis_yard');
      if (h.id === 'lebay') {
        if (!s.at('lebay')) return g.dialogue.say('ch1_lebay_after');
        sale = { t: 0, her: false };
        return g.dialogue.say('ch1_lebay', { choice: ['WALK AWAY', 'BUY HER'], onDone: () => {
          g.input.unlock(); s.herChoice = sale.her; sale = null; s.go('running');
          g.dialogue.say(s.herChoice ? 'ch1_bought_her' : 'ch1_bought', { variant: 'early', onDone: () => g.dialogue.say('ch1_running') });
        } });
      }
      if (h.id === 'gas' && s.pick('gas')) { g.audio.sfx('confirm'); return g.dialogue.say(partAt('gas').found); }
      if (h.id === 'dcar') { if (s.carrying) return g.dialogue.say('ch1_carrying'); if (s.pick('cables')) { g.audio.sfx('confirm'); g.dialogue.say(partAt('cables').found); } return; }
      if (h.id === 'fit') { const p = s.fit(); if (!p) return g.dialogue.say('ch1_need'); g.audio.sfx('creak'); sc.flash = 0.12; return g.dialogue.say(p.fitted); }
      if (h.id === 'crank') { crank = { v: 0, t: 0 }; sc.player.hidden = true; g.audio.sfx('lamps'); } // he climbs in behind the wheel
    },
    objective: () => (crank ? '' : s.objective()),
  };
  function finish(sc) {
    s.done = true; s.save();
    sc.leave(() => { g.card = { lines: s.d.end_card, portrait: 'arnie_early_portrait', hold: 8, next: () => g.startChapter(false) }; g.go('card'); }, 1.2);
  }
}
