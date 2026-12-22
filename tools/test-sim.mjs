// Headless tests for input mapping, vehicle handling, collisions, condition/regeneration state and sync.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Vehicle } from '../src/sim/vehicle.js';
import { World } from '../src/sim/world.js';
import { Condition } from '../src/sim/condition.js';
import { obbVsObb, obbVsCircle, panelFromNormal } from '../src/sim/geometry.js';
import { Input, DEFAULT_KEYS, K, LABELS } from '../src/engine/input.js';
import { autopilot, nearestOnPath } from '../src/sim/autopilot.js';
import { Chapter2 } from '../src/story/chapter2.js';
import { Chapter1 } from '../src/story/chapter1.js';
import { Chapter3 } from '../src/story/chapter3.js';
import { Chapter4 } from '../src/story/chapter4.js';
import { Chapter5 } from '../src/story/chapter5.js';
import { Chapter6 } from '../src/story/chapter6.js';
import { Chapter7, rideDrive } from '../src/story/chapter7.js';
import { Chapter8 } from '../src/story/chapter8.js';
import { Epilogue } from '../src/story/epilogue.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const J = p => JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', p), 'utf8'));
const H = J('data/handling.json'), L = J('levels/rockbridge-night.json'), M = J('manifest.json');
let pass = 0, fail = 0;
const t = (name, fn) => { try { fn(); pass++; console.log(`  ok   ${name}`); } catch (e) { fail++; console.log(`FAIL   ${name}\n       ${e.message}`); } };
const assert = (c, m) => { if (!c) throw new Error(m); };
const road = { grip: 1, drag: 0.6 }, lawn = L.surfaces.lawn;
const run = (car, sec, input, surf = road) => { for (let i = 0; i < sec * 60; i++) car.step(1 / 60, input, surf); };

// ---------- input ----------
t('input: browser keyboard layout maps to the NES pad, edges detected, prompts name the real key', () => {
  const store = new Map(); const inp = new Input({ getItem: k => store.get(k), setItem: (k, v) => store.set(k, v) });
  for (const [code, btn] of [['Space', 'a'], ['Enter', 'a'], ['KeyX', 'b'], ['KeyR', 'select'], ['Escape', 'start'], ['KeyW', 'up'], ['ArrowLeft', 'left']]) {
    inp.down.clear(); inp.poll([]); inp.down.add(code); inp.poll([]); assert(inp.held(btn) && inp.pressed(btn), `${code} presses ${btn}`);
  }
  inp.down.clear(); inp.poll([]);
  inp.down.add('Space'); inp.poll([]); inp.poll([]); assert(inp.held('a') && !inp.pressed('a'), 'A held, not re-pressed');
  inp.down.delete('Space'); inp.poll([]); assert(inp.released('a'), 'A released');
  assert(!Object.entries(DEFAULT_KEYS).some(([b, ks]) => Object.entries(DEFAULT_KEYS).some(([b2, ks2]) => b !== b2 && ks.some(k => ks2.includes(k)))), 'no key drives two buttons');
  LABELS.mode = 'keys'; assert(K('HOLD {SELECT}: SHOW HIM') === 'HOLD R: SHOW HIM' && K('{A}: TALK') === 'SPACE: TALK' && K('{GAS} GAS') === 'UP GAS', 'keyboard prompts name keys');
  LABELS.mode = 'pad'; assert(K('HOLD {SELECT}: SHOW HIM') === 'HOLD SELECT: SHOW HIM' && K('{GAS}') === 'A', 'gamepad prompts name NES buttons'); LABELS.mode = 'keys';
  inp.remap('a', ['KeyQ']); inp.down.add('KeyQ'); inp.poll([]); assert(inp.held('a'), 'remap works');
  assert(JSON.parse(store.get('christine.keys.v2')).a[0] === 'KeyQ' && K('{A}') === 'Q', 'remap persisted and prompts follow it');
});
t('input: gamepad dead zone ignores drift, honours D-pad + buttons', () => {
  const inp = new Input({ getItem: () => null, setItem() {} });
  const pad = (axes, pressed = []) => ({ axes, buttons: [...Array(16)].map((_, i) => ({ pressed: pressed.includes(i) })) });
  inp.poll([pad([0.2, -0.2])]); assert(!inp.held('left') && !inp.held('up'), 'drift ignored');
  inp.poll([pad([-0.9, 0], [0, 8])]); assert(inp.held('left') && inp.held('a') && inp.held('select'), 'stick + A + select');
  assert(DEFAULT_KEYS.select.includes('ShiftLeft'), 'select on Shift');
});

// ---------- handling ----------
t('vehicle: accelerates, caps speed, heavy (not instant)', () => {
  const c = new Vehicle(H.christine);
  run(c, 0.5, { throttle: 1, brake: 0, steer: 0 }); assert(c.speed > 30 && c.speed < 80, `0.5s speed ${c.speed.toFixed(1)}`);
  run(c, 8, { throttle: 1, brake: 0, steer: 0 }); assert(c.speed <= H.christine.maxSpeed + H.christine.accel / 60 + 0.01 && c.speed > H.christine.maxSpeed * 0.8, `top ${c.speed.toFixed(1)}`);
});
t('vehicle: brakes to a stop, then reverses with B held', () => {
  const c = new Vehicle(H.christine); run(c, 3, { throttle: 1, brake: 0, steer: 0 });
  let tStop = 0; while (c.speed > 0.5 && tStop < 5) { c.step(1 / 60, { throttle: 0, brake: 1, steer: 0 }, road); tStop += 1 / 60; }
  assert(tStop < 2, `stopped in ${tStop.toFixed(2)}s`);
  run(c, 2, { throttle: 0, brake: 1, steer: 0 }); assert(c.speed < -20 && c.speed >= -H.christine.maxReverse - H.christine.reverseAccel / 60 - 0.01, `reverse ${c.speed.toFixed(1)}`);
});
t('vehicle: no turning on the spot; reverse steering inverts', () => {
  const c = new Vehicle(H.christine); run(c, 1, { throttle: 0, brake: 0, steer: 1 }); assert(Math.abs(c.a) < 1e-6, 'stationary turn');
  const f = new Vehicle(H.christine); run(f, 1, { throttle: 1, brake: 0, steer: 1 }); assert(f.a > 0.3, 'forward right turn = clockwise');
  const r = new Vehicle(H.christine); run(r, 1.2, { throttle: 0, brake: 1, steer: 1 }); assert(r.a < 0, 'reverse right = anticlockwise');
});
t('vehicle: wet grass lets the tail slide (lateral speed survives longer)', () => {
  const mk = surf => { const c = new Vehicle(H.christine); run(c, 3, { throttle: 1, brake: 0, steer: 0 }, surf); run(c, 0.4, { throttle: 1, brake: 0, steer: 1 }, surf); return Math.abs(c.lateral); };
  const a = mk(road), b = mk(lawn); assert(b > a * 1.5, `lawn lateral ${b.toFixed(1)} vs road ${a.toFixed(1)}`);
});
t('vehicle: 16-heading art index follows continuous heading', () => {
  const c = new Vehicle(H.christine);
  const cases = [[-Math.PI / 2, 0], [0, 4], [Math.PI / 2, 8], [Math.PI, 12], [-Math.PI / 4, 2], [-Math.PI / 2 + 0.1, 0], [-Math.PI / 2 + 0.3, 1]];
  for (const [a, want] of cases) { c.a = a; assert(c.headingIndex16() === want, `a=${a.toFixed(2)} -> ${c.headingIndex16()} want ${want}`); }
  assert(M.assets.find(x => x.id === 'christine_drive').headings[4] === 'E', 'manifest heading order');
});

// ---------- collision ----------
t('geometry: SAT box/box + box/circle + panel attribution', () => {
  const A = { x: 0, y: 0, a: 0, l: 46, w: 18 };
  assert(obbVsObb(A, { x: 40, y: 0, a: 0, l: 40, w: 18 }), 'overlap detected');
  assert(!obbVsObb(A, { x: 60, y: 0, a: 0, l: 20, w: 18 }), 'separation');
  const m = obbVsCircle(A, 25, 0, 4); assert(m && m.nx < 0, 'tree ahead pushes back');
  assert(panelFromNormal(0, -1, 0) === 'front', 'front hit');
  assert(panelFromNormal(0, 1, 0) === 'rear', 'rear hit');
  assert(panelFromNormal(0, 0, -1) === 'right', 'right side hit (y down)');
});
t('world: long car never tunnels through a building at top speed', () => {
  const w = new World(L, H); const b = L.solids.find(s => s.label === 'diner');
  const c = new Vehicle(H.christine, b.x - 40, b.y + b.h / 2, 0); c.vx = H.christine.maxSpeed * 1.4;
  let impacts = []; for (let i = 0; i < 120; i++) impacts.push(...w.integrate(c, 1 / 60));
  const o = c.obb(); const inside = c.x + o.l / 2 > b.x + 1 && c.x - o.l / 2 < b.x + b.w && c.y > b.y && c.y < b.y + b.h;
  assert(!inside, `car at ${c.x.toFixed(1)} inside diner`); assert(impacts.some(i => i.strength > 100 && i.panel === 'front'), 'front impact reported');
});
t('world: road/gutter/sidewalk/lawn surfaces come from level data', () => {
  const w = new World(L, H); const [x, y] = L.road.points[0];
  assert(w.surfaceAt(x, y - 30).kind === 'road', 'centre is road');
  assert(w.surfaceAt(x + 31, y - 30).kind === 'gutter', 'gutter');
  assert(w.surfaceAt(x + 45, y - 30).kind === 'sidewalk', 'sidewalk');
  assert(w.surfaceAt(x + 120, y - 30).kind === 'lawn', 'lawn');
});
t('world: van waits for its trigger, then drives its lane; blocks politely', () => {
  const w = new World(L, H); const car = new Vehicle(H.christine, L.start.x, L.start.y, -Math.PI / 2);
  const s0 = w.van.s; w.updateVan(1, car); assert(!w.van.active && w.van.s === s0, 'dormant far away');
  const p = w.road.at(s0 - 200); car.x = p.x; car.y = p.y; w.updateVan(1 / 60, car); assert(w.van.active, 'activated');
  for (let i = 0; i < 60; i++) w.updateVan(1 / 60, { x: -999, y: -999 }); assert(w.van.s < s0, 'moving toward town gate');
  const ahead = { x: w.van.x + Math.cos(w.van.a) * 30, y: w.van.y + Math.sin(w.van.a) * 30 }; const s1 = w.van.s;
  for (let i = 0; i < 60; i++) w.updateVan(1 / 60, ahead); assert(w.van.s === s1, 'holds behind a blocking car');
});

// ---------- condition / regeneration ----------
const cond = () => new Condition({ regen: H.regen, damage: H.damage });
t('condition: impacts raise damage and stage; panels track side', () => {
  const c = cond(); c.hit('front', 0.2); assert(c.stage === 'light', c.stage); c.hit('left', 0.6); assert(c.stage === 'mangled' || c.stage === 'damaged', c.stage);
  assert(c.panels.front > 0 && c.panels.left > c.panels.rear, 'panel attribution');
});
t('regeneration: only when stopped, damaged, and charged', () => {
  const c = cond(); c.set(0.8);
  c.update(0.1, true, 30); assert(!c.regenActive && c.damage === 0.8, 'not while moving');
  c.charge = 0; c.update(0.1, true, 0); assert(!c.regenActive, 'not without charge');
  const p = cond(); p.update(0.1, true, 0); assert(!p.regenActive, 'not when pristine');
  const ev = [...c.drain(), ...p.drain()].filter(e => e.type === 'regen_denied').map(e => e.why);
  assert(ev.includes('moving') && ev.includes('pristine'), `denials ${ev}`);
});
t('regeneration: steps through all 8 rebuild frames in order and ends pristine', () => {
  const c = cond(); c.set(1); const frames = [c.rebuildFrame()];
  for (let i = 0; i < 600 && c.damage > 0; i++) { c.update(1 / 60, true, 0); for (const e of c.drain()) if (e.type === 'regen_frame') frames.push(e.frame); }
  assert(JSON.stringify(frames) === JSON.stringify([0, 1, 2, 3, 4, 5, 6, 7]), `frames ${frames}`);
  assert(c.damage === 0 && c.stage === 'pristine' && !c.regenActive, 'pristine at end');
  assert(c.charge < 1 && c.charge > 0, `charge used ${c.charge.toFixed(2)}`);
});
t('regeneration: releasing interrupts and keeps partial repair; impact interrupts', () => {
  const c = cond(); c.set(1); for (let i = 0; i < 60; i++) c.update(1 / 60, true, 0);
  const mid = c.damage; c.update(1 / 60, false, 0);
  assert(!c.regenActive && mid < 1 && mid > 0 && c.damage === mid, 'partial kept'); assert(c.drain().some(e => e.type === 'regen_interrupt' && e.why === 'released'), 'interrupt event');
  for (let i = 0; i < 10; i++) c.update(1 / 60, true, 0); c.hit('front', 0.1);
  assert(!c.regenActive && c.drain().some(e => e.why === 'impact'), 'impact interrupts');
});
t('regeneration: charge drains while mending and recovers at rest (no infinite mending)', () => {
  const c = cond(); c.set(1); let n = 0;
  while (c.charge > H.regen.minCharge && n < 2000) { c.update(1 / 60, true, 0); if (c.damage === 0) c.set(1); n++; }
  assert(c.charge <= H.regen.minCharge + 0.01, 'charge exhausted'); const before = c.damage;
  c.update(1 / 60, true, 0); assert(c.damage === before, 'no mend on empty');
  for (let i = 0; i < 600; i++) c.update(1 / 60, false, 0); assert(c.charge > 0.3, 'recharges');
});
t('sync: visual rows/frames are a pure function of simulation state', () => {
  const c = cond(); const D = M.assets.find(a => a.id === 'christine_drive');
  c.set(0); assert(D.condition_rows[c.driveRow()] === 'pristine', 'pristine row');
  c.set(0.3); assert(D.condition_rows[c.driveRow()] === 'light', 'light row');
  c.set(0.6); assert(D.condition_rows[c.driveRow()] === 'damaged', 'damaged row');
  c.set(1); assert(D.condition_rows[c.driveRow()] === 'mangled', 'mangled row');
  c.update(1 / 60, true, 0); for (let i = 0; i < 40; i++) c.update(1 / 60, true, 0);
  const r = D.condition_rows[c.driveRow()]; assert(r.startsWith('rebuild_'), `mending row ${r}`);
  const g = c.garageFrame(); assert(g.sheet === 'christine_regeneration' && g.frame === c.rebuildFrame(), 'garage frame = rebuild frame');
  for (let i = 0; i < 600; i++) c.update(1 / 60, true, 0); for (let i = 0; i < 60; i++) c.update(1 / 60, false, 0);
  assert(c.driveRow() === 0 && c.garageFrame().frame === 2 && c.garageFrame().sheet === 'christine_garage', 'pristine art when complete');
});

// ---------- chapter 2: possession + story ----------
const memStore = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
t('possession: a locked pad shows only her buttons; the player\'s presses survive in raw', () => {
  const inp = new Input(memStore());
  inp.down.add('ArrowLeft'); inp.poll([]);
  assert(inp.held('left'), 'free pad reads the player');
  inp.lock(() => ({ right: true, a: true })); inp.poll([]);
  assert(!inp.held('left') && inp.held('right') && inp.held('a'), 'locked pad reads her script');
  assert(inp.rawHeld('left') && !inp.rawHeld('right'), 'raw keeps the ignored press for the HUD');
  assert(inp.axis.x === 1, 'axis follows the script');
  inp.unlock(); inp.poll([]);
  assert(inp.held('left') && !inp.held('right'), 'control returns on unlock');
});
t('possession: her autopilot drives the real road from the gate to the bend without leaving it', () => {
  const C2 = J('data/chapter2.json'), w = new World(L, H), car = new Vehicle(H.christine, L.start.x, L.start.y, (L.start.heading * Math.PI) / 180);
  const pts = L.road.points, bend = L.checkpoints.find(c => c.id === 'bend');
  let worst = 0, reached = false;
  for (let i = 0; i < 60 * 20 && !reached; i++) {
    const pad = autopilot(car, pts, C2.possession_drive.autopilot);
    car.step(1 / 60, { throttle: pad.a ? 1 : 0, brake: pad.b ? 1 : 0, steer: (pad.right ? 1 : 0) - (pad.left ? 1 : 0) }, w.surfaceAt(car.x, car.y), 0);
    w.integrate(car, 1 / 60);
    worst = Math.max(worst, nearestOnPath(pts, car.x, car.y).d);
    reached = Math.hypot(car.x - bend.x, car.y - bend.y) < bend.r;
  }
  assert(reached, `never reached the bend (at ${car.x | 0},${car.y | 0})`);
  assert(worst < L.road.width / 2 + 6, `strayed ${worst.toFixed(1)}px from the centreline`);
});
t('chapter 2: parts → restoration stages → possession beat; Arnie\'s look changes; save/load', () => {
  const st = memStore(), s = new Chapter2(J('data/chapter2.json'), st); s.go('find_parts');
  assert(s.carStory === 'neglected' && s.arnieLook === 'early', 'starts neglected, early Arnie');
  assert(!s.install(), 'nothing to install without a part');
  s.pick('grille'); assert(!s.pick('headlamp'), 'one part in hand at a time');
  s.install(); assert(s.carStory === 'restoring' && s.at('find_parts'), 'first part: restoring');
  s.pick('headlamp'); s.install();
  assert(s.carStory === 'restoring_2' && s.at('possession_garage') && s.arnieLook === 'mid', 'second part: possession, mid look');
  const r = new Chapter2(J('data/chapter2.json'), st).load();
  assert(r.at('possession_garage') && r.installed.length === 2 && Chapter2.hasSave(st), 'state survives a reload');
  r.go('morning'); assert(r.carStory === null, 'after the night the condition model owns her look');
  const garage = M.assets.find(a => a.id === 'christine_garage');
  assert(garage.state_frames.restoring_2 === 6 && !garage.spare_frames.includes(6), 'restoring_2 lives in garage frame 6');
});
t('chapter 2: possession timeline fits the supplied 10 s cue and every beat has a dialogue line', () => {
  const C2 = J('data/chapter2.json'), P = C2.possession_drive, D = J('data/dialogue.json');
  assert(P.seize < P.black && P.black < P.station && P.station < P.road && P.road < P.release && P.release <= 10.05, 'ordered, within 10 s');
  assert(fs.existsSync(path.join(ROOT, 'assets', M.audio[P.audio])), 'possession cue on disk');
  for (const k of ['ch2_arrive', 'ch2_rules', 'ch2_possessed_radio', 'ch2_morning', 'ch2_released', 'ch2_goal', ...C2.parts.flatMap(p => [p.found, p.installed])]) assert(D.lines[k], `missing line ${k}`);
});

t('chapter 1: look her over -> LeBay -> parts -> start; one part in hand; save/load', () => {
  const st = memStore(), C1 = J('data/chapter1.json'), s = new Chapter1(C1, st); s.go('inspect');
  s.look('fins'); s.look('fins'); assert(s.at('inspect') && s.looked.length === 1, 'looking twice counts once');
  for (const i of C1.inspect.slice(1, C1.inspect_needed)) s.look(i.id);
  assert(s.at('lebay'), `LeBay appears after ${C1.inspect_needed} looks`);
  s.go('running'); assert(!s.fit(), 'nothing to fit empty-handed');
  s.pick('gas'); assert(!s.pick('cables'), 'one part at a time'); s.fit();
  s.pick('cables'); s.fit(); assert(s.at('start') && s.fitted.length === 2, 'both parts fitted -> start');
  const r = new Chapter1(C1, st).load(); assert(r.at('start') && Chapter1.hasSave(st), 'survives reload');
});
t('chapter 1 + prologue: every scripted line exists and every new asset is in the manifest', () => {
  const D = J('data/dialogue.json'), C1 = J('data/chapter1.json'), ids = new Set(M.assets.map(a => a.id));
  const keys = ['ch1_school_open', 'ch1_dennis', 'ch1_spot', 'ch1_lebay_out', 'ch1_lebay', 'ch1_bought', 'ch1_bought_her', 'ch1_running', 'ch1_crank_fail', 'ch1_alive', ...C1.inspect.map(i => i.say), ...C1.parts.flatMap(p => [p.found, p.fitted])];
  for (const k of keys) assert(D.lines[k], `missing line ${k}`);
  for (const id of ['factory_day', 'factory_night', 'fury_beige', 'fury_beige_open', 'christine_hood', 'worker_1957', 'rockbridge_high', 'lebay_yard', 'dennis', 'lebay', 'lebay_portrait', 'dennis_car', 'ch1_props', 'christine_for_sale']) assert(ids.has(id), `manifest lacks ${id}`);
  assert(D.speakers.lebay?.portrait === 'lebay_portrait', 'LeBay speaks with his portrait');
});

t('chapter 3: beats save and resume; every scripted line, route line and asset exists', () => {
  const st = memStore(), C3 = J('data/chapter3.json'), D = J('data/dialogue.json'), ids = new Set(M.assets.map(a => a.id));
  const s = new Chapter3(C3, st); s.go('lot'); assert(s.objective() === 'WAIT FOR ARNIE', 'lot objective');
  s.herWords = true; s.go('route'); const r = new Chapter3(C3, st).load();
  assert(r.at('route') && r.herWords && Chapter3.hasSave(st), 'resumes on the route with her words remembered');
  const keys = ['ch3_wait', 'ch3_arrive', 'ch3_arnie', 'ch3_leigh_walk', 'ch3_leigh', 'ch3_ask', 'ch3_ask_her', C3.route.hit, C3.route.end, ...C3.route.lines.map(l => l.key)];
  for (const k of keys) assert(D.lines[k], `missing line ${k}`);
  for (const id of ['leigh', 'dennis_football', 'opponent', 'rockbridge_field', 'christine_far']) assert(ids.has(id), `manifest lacks ${id}`);
  const L = J('levels/rockbridge-night.json'); assert(L.checkpoints.some(c => c.id === C3.route.goal), 'route goal is a real checkpoint');
  const G = C3.game; assert(G.tacklers.every(x => x < G.seize_x) && G.window[0] < G.window[1], 'tacklers come before the lot; juke window sane');
});

t('chapter 4: beats save and resume; lines, assets and the no-game-over breath floor', () => {
  const st = memStore(), C4 = J('data/chapter4.json'), D = J('data/dialogue.json'), ids = new Set(M.assets.map(a => a.id));
  const s = new Chapter4(C4, st); s.reply = 1; s.tugs = 2; s.go('outside');
  const r = new Chapter4(C4, st).load(); assert(r.at('outside') && r.reply === 1 && r.tugs === 2 && Chapter4.hasSave(st), 'resumes outside with her reply and the tugs');
  r.done = true; r.go('end'); assert(!Chapter4.hasSave(st), 'a finished chapter is not a save to continue');
  for (const k of ['ch4_talk', 'ch4_reply_0', 'ch4_reply_1', 'ch4_leave', 'ch4_alone', 'ch4_radio', 'ch4_bite', 'ch4_choke', 'ch4_door', 'ch4_hint', 'ch4_plead', 'ch4_patron', 'ch4_after']) assert(D.lines[k], `missing line ${k}`);
  assert(C4.reply_choice.length === 2, 'two replies');
  for (const id of ['drivein_lot', 'cabin', 'cabin_seat', 'cabin_glow', 'cabin_people', 'patron', 'christine_garage', 'christine_garage_lights']) assert(ids.has(id), `manifest lacks ${id}`);
  const B = C4.breath; assert(B.floor > 0 && B.drain_inside > 0 && B.drain_outside > 0, 'her breath drains but never to nothing');
  assert(C4.lot.door_x < C4.lot.start_x && C4.lot.tugs_before_hint >= 1, 'the run is toward the car; the hint follows a tug');
});

t('chapter 5: the wreck takes her all the way down; "show me" unlocks regeneration; lines and cast exist', () => {
  const st = memStore(), C5 = J('data/chapter5.json'), D = J('data/dialogue.json'), ids = new Set(M.assets.map(a => a.id));
  const total = C5.blows.reduce((n, b) => n + b[1], 0); assert(total >= 0.999, `the blows add up to a mangled car (${total.toFixed(2)})`);
  assert(C5.blows.every(b => C5.gang[b[0]]), 'every blow belongs to someone in the gang');
  const s = new Chapter5(C5, st); s.remembered = ['buddy', 'moochie']; s.go('showme'); assert(new Chapter5(C5, st).load().remembered.join() === 'buddy,moochie', 'the faces she remembered carry forward');
  assert(C5.gang.every(g => g.name) && C5.remember_secs > 0, 'every face has a name to learn');
  assert(J('data/dialogue.json').lines.ch5_in[0][1].includes('CUNTINGHAM'), 'Buddy calls him what Buddy calls him'); assert(new Chapter5(C5, st).load().at('showme') && Chapter5.hasSave(st), 'resumes at show me');
  assert(!Chapter5.regenUnlocked(st), 'regeneration starts locked'); s.unlockRegen(); assert(Chapter5.regenUnlocked(st), 'show me unlocks regeneration');
  for (const k of ['ch5_in', 'ch5_watch', 'ch5_hint', 'ch5_light', 'ch5_morning', 'ch5_night', 'ch5_done']) assert(D.lines[k], `missing line ${k}`);
  for (const g of C5.gang) { assert(ids.has(g.id), `manifest lacks ${g.id}`); assert(D.speakers[g.id], `no speaker ${g.id}`); }
  // a full mend from mangled must fit in one charge with the shipped tuning, or "show me" could stall
  const H = J('data/handling.json').regen; assert(H.cost / H.rate < 1 - H.minCharge, 'one full charge covers one full mend');
});

t('chapter 6: she goes down the list; the dock is too low for her; Junkins finds nothing; Buddy says it right', () => {
  const st = memStore(), C6 = J('data/chapter6.json'), C5 = J('data/chapter5.json'), D = J('data/dialogue.json'), ids = new Set(M.assets.map(a => a.id));
  const s = new Chapter6(C6, st); s.go('alley'); s.strike('moochie'); s.strike('moochie', 'richie', 'vandenberg'); s.go('station');
  const r = new Chapter6(C6, st).load(); assert(r.at('station') && Chapter6.hasSave(st), 'resumes at the station');
  assert(r.killed.join() === 'moochie,richie,vandenberg', 'each name is struck once, in order');
  s.strike('buddy'); assert(C5.gang.every(g => s.killed.includes(g.id)), 'by the road every name she remembered is struck');
  const al = M.assets.find(a => a.id === 'alley').scene, car = M.assets.find(a => a.id === 'christine_garage');
  assert(al.w === 512 && al.lintelY < car.origin.y + 204 - 25, 'the dock slab is lower than her roofline (it has to crush her)');
  for (const id of ['alley', 'alley_fg', 'junkins', 'junkins_portrait', 'moochie', 'richie', 'vandenberg']) assert(ids.has(id), `manifest lacks ${id}`);
  for (const k of ['ch6_alley', 'ch6_moochie_sees', 'ch6_moochie_trapped', 'ch6_heal', 'ch6_buddy_sees', 'ch6_junkins_wait', 'ch6_junkins', 'ch6_junkins_car', 'ch6_after_junkins']) assert(D.lines[k], `missing line ${k}`);
  assert(D.speakers.junkins?.portrait === 'junkins_portrait', 'Junkins speaks with his portrait');
  const buddy = Object.values(D.lines).flat().filter(l => l[0] === 'buddy' && /CUN[NT]/.test(l[1]));
  assert(buddy.length && buddy.every(l => l[1].includes('CUNTINGHAM')), 'every Buddy line that names Arnie says CUNTINGHAM');
  assert(C6.rev_secs > 0 && C6.rev_auto > C6.rev_secs, 'the rev waits for the player before she does it herself');
});

t('chapter 7: the ride fits the road; she takes the wheel twice; the den has cover; the plan is made', () => {
  const st = memStore(), C7 = J('data/chapter7.json'), D = J('data/dialogue.json'), ids = new Set(M.assets.map(a => a.id));
  const s = new Chapter7(C7, st); s.go('morning'); s.told = true; s.save();
  const r = new Chapter7(C7, st).load(); assert(r.at('morning') && r.told && Chapter7.hasSave(st), 'resumes at the morning, remembers what Dennis told Junkins');
  const R = C7.ride, last = Math.max(...R.lines.map(l => l.at), ...R.seize.map(z => z.at));
  assert(last < 440, `every line and seize happens before the bend (${last})`);
  assert(R.seize.length === 2 && R.seize.every(z => z.line && D.lines[z.line] && z.speed > 0), 'two seizes, each with a line');
  const d1 = rideDrive({}, { d: C7 }), d2 = rideDrive({}, { d: C7 }); d1.seize[0].done = true; assert(!d2.seize[0].done && !C7.ride.seize[0].done, 'a replay gets fresh seizes');
  const den = M.assets.find(a => a.id === 'den').scene, dd = C7.den;
  assert(den.windows.length === 2 && den.phoneX > den.chairX, 'two windows, phone across the room');
  assert(dd.sweep_secs * (1 - dd.on) * dd.walk > 60, 'a dark gap is long enough to cross the widest open floor');
  for (const id of ['den', 'darnell', 'junkins', 'leigh', 'lebay', 'dennis', 'darnells_exterior', 'lebay_yard']) assert(ids.has(id), `manifest lacks ${id}`);
  for (const k of ['ch7_ride_1', 'ch7_ride_2', 'ch7_ride_3', 'ch7_ride_hit', 'ch7_ride_end', 'ch7_den_in', 'ch7_den_caught', 'ch7_phone', 'ch7_quiet', 'ch7_junkins', 'ch7_junkins_tell', 'ch7_junkins_quiet', 'ch7_tracks', 'ch7_bay', 'ch7_leigh_comes', 'ch7_lebay', 'ch7_lebay_garage', 'ch7_plan']) assert(D.lines[k], `missing line ${k}`);
});

t('chapter 8: Leigh can make the switch between charges; the fight is learnable and finite', () => {
  const st = memStore(), C8 = J('data/chapter8.json'), D = J('data/dialogue.json'), ids = new Set(M.assets.map(a => a.id));
  const s = new Chapter8(C8, st); s.go('loader'); const r = new Chapter8(C8, st).load(); assert(r.at('loader') && Chapter8.hasSave(st), 'resumes at the loader');
  const ar = M.assets.find(a => a.id === 'arena').scene, Lg = C8.leigh, H = C8.her;
  assert(ar.pit[0] > ar.switchX && ar.pit[1] < ar.stairs[0] && ar.office[0] >= ar.stairs[1], 'switch, pit, stairs, office run left to right');
  assert(Lg.ends[0] < ar.switchX + 40 && Lg.ends[1] <= ar.bayX, 'her run covers the switch (it is never safe to dawdle there)');
  // from the pit, once she stops at the far end: run to the switch and hold it before she arrives
  const run = (ar.pit[1] - ar.switchX) / Lg.walk + Lg.switch_secs, window = Lg.idle + Lg.aim + (Lg.ends[1] - ar.switchX) / Lg.speed;
  assert(run + 0.5 < window, `the crossing is possible with half a second to spare (${run.toFixed(2)} vs ${window.toFixed(2)})`);
  assert(H.mend_secs.every((v, i) => !i || v < H.mend_secs[i - 1]), 'each rebuild is faster than the last');
  const hitsToMend = Math.ceil(H.mend_at / H.hit_damage); assert(hitsToMend >= 3, 'she takes several clean hits before she tries to rebuild');
  assert(H.mend_heal > H.hit_damage * 2, 'a rebuild you fail to stop costs you more than two clean hits');
  assert(H.mend_secs[H.mend_secs.length - 1] > 1.6, 'even the fastest rebuild leaves time to reach her');
  assert(C8.loader.restart_hp > 0 && C8.loader.restart_secs > 0, 'a stalled loader can be restarted: no dead end');
  for (const id of ['arena', 'loader', 'christine_regeneration', 'christine_garage_lights', 'leigh', 'dennis']) assert(ids.has(id), `manifest lacks ${id}`);
  const ld = M.assets.find(a => a.id === 'loader'); assert(ld.columns === 5, 'the loader sheet declares its five frames');
  for (const k of ['ch8_in', 'ch8_arnie', 'ch8_arnie_gone', 'ch8_leigh_go', 'ch8_door', 'ch8_win']) assert(D.lines[k], `missing line ${k}`);
  for (const [, [who]] of Object.entries(C8.shouts)) assert(D.speakers[who], `shout speaker ${who}`);
  assert(Object.values(C8.shouts).every(([, txt]) => txt.length * 6 + 12 <= 250), 'every shout fits on screen');
});

t('chapter 8: crowding her does not work; the bucket needs a moment between drops', () => {
  const C8 = J('data/chapter8.json'), H = C8.her, Ld = C8.loader;
  assert(H.crowd > 18, 'the crowd zone is wider than the mend-interrupt reach, so parking on her bumper triggers a shove first');
  assert(H.shove_push > H.crowd + 60, 'a shove throws the loader well clear of her');
  assert(H.shove_tell >= 0.3, 'the shove is telegraphed');
  assert(Ld.slam_recover > 0.3, 'the arms need time to lift after every drop: mashing misses');
  assert(C8.shouts.crowd && C8.shouts.crowd[1].length * 6 + 12 <= 250, 'the crowd warning fits');
});

t('chapter 6, the station: two ways in, rebuilds between, Buddy saved for the road', () => {
  const C6 = J('data/chapter6.json'), D = J('data/dialogue.json'), F = C6.forecourt, ids = new Set(M.assets.map(a => a.id));
  for (const id of ['station', 'station_pov_office', 'station_pov_bay', 'christine_front', 'buddy', 'richie', 'vandenberg']) assert(ids.has(id), `manifest lacks ${id}`);
  const sc = M.assets.find(a => a.id === 'station').scene;
  for (const x of [sc.bayX, sc.officeX]) assert(x >= F.min_x - F.line_up && x <= F.max_x + F.line_up, `target at ${x} can be lined up`);
  assert(Math.abs(sc.officeX - sc.bayX) > F.line_up * 2, 'the two targets never both count as lined up');
  assert(F.ram_damage > F.heal_needed, 'after a ram she must rebuild before the next');
  assert(F.bash_damage < F.heal_needed / 3, 'Buddy alone cannot stop her for long');
  for (const k of ['ch6_buddy_sees', 'ch6_station_scatter', 'ch6_station_hurt']) assert(D.lines[k], `missing line ${k}`);
  for (const [who, txt] of Object.values(F.pov_lines)) { assert(D.speakers[who], `speaker ${who}`); assert(txt.length * 6 + 12 <= 244, 'pov line fits'); }
});

t('epilogue: the press, the last image, credits that fit and name the film cast', () => {
  const st = memStore(), E = J('data/epilogue.json'), D = J('data/dialogue.json'), ids = new Set(M.assets.map(a => a.id));
  const s = new Epilogue(E, st); s.go('credits'); assert(new Epilogue(E, st).load().at('credits') && Epilogue.hasSave(st), 'resumes in the credits');
  s.done = true; s.go('end'); assert(!Epilogue.hasSave(st), 'a finished ending is not offered to continue');
  for (const id of ['yard', 'cube', 'cube_close', 'christine_garage', 'dennis', 'leigh', 'junkins']) assert(ids.has(id), `manifest lacks ${id}`);
  assert(M.assets.find(a => a.id === 'cube_close').columns === 3 && M.assets.find(a => a.id === 'cube').columns === 2, 'cube sheets declare their frames');
  for (const k of ['ep_in', 'ep_cube', 'ep_leave', 'ep_radio']) assert(D.lines[k], `missing line ${k}`);
  assert(E.credits.every(([line]) => line.length <= 42), 'every credit line fits the screen');
  const cast = E.credits.map(([l]) => l).join('|');
  for (const n of ['KEITH GORDON', 'JOHN STOCKWELL', 'ALEXANDRA PAUL', 'ROBERT PROSKY', 'HARRY DEAN STANTON', 'ROBERTS BLOSSOM', 'WILLIAM OSTRANDER']) assert(cast.includes(n), `credits name ${n}`);
  assert(/NOT FOR SALE/.test(cast) && /NOT LICENSED/.test(cast), 'credits say it is an unlicensed fan project');
  assert(E.press_secs >= 3, 'the press takes long enough to feel');
});

t('input: a tap shorter than one frame still registers as a press', () => {
  const ev = {}; const target = { addEventListener: (n, f) => { ev[n] = f; } };
  const inp = new Input(memStore()); inp.attach(target);
  ev.keydown({ code: 'Escape', preventDefault() {} }); ev.keyup({ code: 'Escape' });
  inp.poll([]); assert(inp.pressed('start'), 'START seen on the next frame');
  inp.poll([]); assert(!inp.held('start'), 'and released on the one after');
});

await (async () => {
  const { TitleScene } = await import('../src/scenes/title.js');
  t('title: pressing START or A opens the menu, at any time after the intro', () => {
    for (const btn of ['start', 'a']) for (const at of [0.2, 3.5, 12, 60]) {
      const started = [], sfx = { sfx() {}, play() {} };
      const g = { audio: sfx, progress: () => null, startPrologue: () => started.push('new') };
      const sc = new TitleScene(g); sc.enter(); sc.t = at;
      const press = b => ({ pressed: x => x === b, held: () => false });
      sc.update(1 / 60, press(btn)); assert(sc.menu, `${btn} at ${at}s opens the menu`);
      sc.update(1 / 60, press(btn)); assert(started[0] === 'new', `${btn} again starts a new game`);
    }
  });
})();

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
