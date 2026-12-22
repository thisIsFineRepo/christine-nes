// CHRISTINE — boot, fixed-step loop, scene router, integer scaling, captures.
import { attachTouch, layoutTouch } from './ui/touch.js';
import { Assets } from './engine/assets.js';
import { Input } from './engine/input.js';
import { Audio } from './engine/audio.js';
import { Gfx, W, H } from './engine/gfx.js';
import { Condition } from './sim/condition.js';
import { Dialogue } from './ui/dialogue.js';
import { TitleScene } from './scenes/title.js';
import { GarageScene } from './scenes/garage.js';
import { DriveScene } from './scenes/drive.js';
import { CardScene } from './scenes/card.js';
import { ExteriorScene } from './scenes/exterior.js';
import { Chapter2 } from './story/chapter2.js';
import { Chapter1, schoolStage, lebayStage } from './story/chapter1.js';
import { StageScene } from './scenes/stage.js';
import { PrologueScene } from './scenes/prologue.js';
import { FootballScene } from './scenes/football.js';
import { DriveInScene } from './scenes/drivein.js';
import { Chapter4 } from './story/chapter4.js';
import { ResurrectionScene } from './scenes/resurrection.js';
import { Chapter5 } from './story/chapter5.js';
import { VengeanceScene } from './scenes/vengeance.js';
import { HuntScene } from './scenes/hunt.js';
import { StationScene } from './scenes/station.js';
import { Chapter6, junkinsStage } from './story/chapter6.js';
import { DenScene } from './scenes/den.js';
import { Chapter7, rideDrive, morningStage, lebayStage7 } from './story/chapter7.js';
import { Chapter8 } from './story/chapter8.js';
import { ShowdownScene } from './scenes/showdown.js';
import { Epilogue } from './story/epilogue.js';
import { EpilogueScene } from './scenes/epilogue.js';
import { Chapter3, lotStage, routeDrive } from './story/chapter3.js';

const canvas = document.getElementById('screen');
const ctx = canvas.getContext('2d', { alpha: false });
ctx.imageSmoothingEnabled = false;

const game = {
  assets: new Assets('assets/'), input: new Input(), audio: new Audio(), time: 0,
  arnieLook: 'early', carStory: null, scene: null, scenes: {},
};
game.gfx = new Gfx(ctx, game.assets);
game.dialogue = new Dialogue(game);
game.go = name => {
  game.scene?.exit?.();
  game.dialogue.queue = []; game.dialogue.cur = null;
  // side-view scenes put the speech box at the top, clear of the floor where everyone stands and the car sits;
  // the overhead drive and the cabin keep it at the bottom (their scenes may still change it per beat)
  game.dialogue.top = ['stage', 'garage', 'exterior', 'vengeance', 'resurrection', 'hunt', 'den', 'showdown', 'epilogue', 'station'].includes(name);
  game.scene = game.scenes[name]; game.sceneName = name; game.scene.enter?.();
  history.replaceState(null, '', `#${name}`);
};

function fit() {
  // keyboard: whole-number scaling, centred. Touch: the on-screen controller lays out the page (picture on top and
  // the controller below in portrait, controls at the sides in landscape) and the picture snaps to device pixels.
  const wrap = canvas.parentElement;
  if (document.body.classList.contains('touch')) {
    const { k, x, y } = layoutTouch(W, H);
    canvas.style.width = `${W * k}px`; canvas.style.height = `${H * k}px`;
    wrap.style.left = `${x}px`; wrap.style.top = `${y}px`;
    document.body.dataset.scale = Math.max(1, Math.round(k));
    return;
  }
  wrap.style.left = wrap.style.top = '';
  const k = Math.max(1, Math.floor(Math.min(innerWidth / W, (innerHeight - 8) / H)));
  canvas.style.width = `${W * k}px`; canvas.style.height = `${H * k}px`;
  document.body.dataset.scale = k;
}
addEventListener('resize', fit); visualViewport?.addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 250)); fit();
addEventListener('keydown', e => { game.audio.unlock(); if (e.code === 'KeyF') document.body.classList.toggle('crt'); if (e.code === 'F9') { e.preventDefault(); game.assets.reload(); } }, true);
// sound may only start from a real gesture; on phones that is the end of a touch, not its start
for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click']) addEventListener(ev, () => game.audio.unlock(), { capture: true, passive: true });
game.input.attach(window);
attachTouch(game.input, canvas, () => { game.audio.unlock(); fit(); });

// Screenshot capture → POST /capture (dev server) at native and integer scale.
window.__christine = game;
window.__capture = async (name, scale = 1) => {
  const c = document.createElement('canvas'); c.width = W * scale; c.height = H * scale;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(canvas, 0, 0, W * scale, H * scale);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const res = await fetch(`/capture?name=${encodeURIComponent(`${name}-${scale}x`)}`, { method: 'POST', body: blob });
  return res.text();
};
// Deterministic stepping for captures/tests.
window.__step = (n = 1, held = {}) => {
  for (let i = 0; i < n; i++) { game.input.poll([]); for (const [k, v] of Object.entries(held)) game.input.raw[k] = v; game.input.apply(); tick(1 / 60); }
  render();
};

const STEP = 1 / 60; let acc = 0, last = performance.now(), frozen = false;
function tick(dt) { game.time += dt; game.scene.update(dt, game.input); game.input.endFrame(); }
function render() { ctx.fillStyle = '#07080f'; ctx.fillRect(0, 0, W, H); game.scene.draw(game.gfx); }
function frame(now) {
  if (!frozen) {
    acc += Math.min(0.1, (now - last) / 1000); last = now;
    while (acc >= STEP) { game.input.poll(); tick(STEP); acc -= STEP; }
    render();
  } else last = now;
  requestAnimationFrame(frame);
}
window.__freeze = f => { frozen = f; };

(async () => {
  await game.assets.load();
  for (const [id, path] of Object.entries(game.assets.manifest.audio || {})) game.audio.loadSample(id, game.assets.root + path);
  if (game.assets.diagnostics.length) console.warn('asset diagnostics', game.assets.diagnostics);
  const d = game.assets.data.handling;
  game.cond = new Condition({ regen: d.regen, damage: d.damage });
  game.cond.set(0.85); // she arrives at Darnell's already wrecked: try regeneration first
  game.scenes = { title: new TitleScene(game), garage: new GarageScene(game), drive: new DriveScene(game), card: new CardScene(game), exterior: new ExteriorScene(game), stage: new StageScene(game), prologue: new PrologueScene(game), football: new FootballScene(game), vengeance: new VengeanceScene(game), drivein: new DriveInScene(game), resurrection: new ResurrectionScene(game), hunt: new HuntScene(game), station: new StationScene(game), den: new DenScene(game), showdown: new ShowdownScene(game), epilogue: new EpilogueScene(game) };
  // Campaign progress: which chapter CONTINUE resumes. Each chapter keeps its own beat save.
  game.progress = (ch) => { if (ch) localStorage.setItem('christine.progress', ch); return localStorage.getItem('christine.progress'); };
  game.startPrologue = () => { game.chapter = false; game.driveDef = null; game.progress('prologue'); game.go('prologue'); };
  game.playStage = (name) => { game.stageDef = (name === 'school' ? schoolStage : lebayStage)(game, game.ch1); game.go('stage'); };
  game.startCh1 = (resume = false) => {
    game.chapter = false; game.carStory = null; game.driveDef = null; game.progress('ch1');
    game.ch1 = new Chapter1(game.assets.data.chapter1);
    if (resume) game.ch1.load(); else game.ch1.save();
    const s = game.ch1;
    if (!resume || s.at('card')) {
      game.card = { lines: s.d.card, portrait: 'arnie_early_portrait', hold: 6, next: () => { s.go('school'); game.playStage('school'); } };
      return game.go('card');
    }
    if (s.at('school')) return game.playStage('school');
    if (s.at('end')) return game.startChapter(false);
    return game.playStage('lebay');
  };
  game.continueGame = () => { const p = game.progress(); if (p === 'ep') game.startEpilogue(true); else if (p === 'ch8') game.startCh8(true); else if (p === 'ch7') game.startCh7(true); else if (p === 'ch6') game.startCh6(true); else if (p === 'ch5') game.startCh5(true); else if (p === 'ch4') game.startCh4(true); else if (p === 'ch3') game.startCh3(true); else if (p === 'ch2') game.startChapter(true); else if (p === 'ch1') game.startCh1(true); else game.startPrologue(); };
  window.__ch1 = () => game.ch1;
  // Chapter 2 routing: every beat maps to the scene that plays it, so CONTINUE can resume anywhere
  game.startChapter = (resume = false) => {
    game.chapter = true; game.driveDef = null; game.progress('ch2'); game.story = new Chapter2(game.assets.data.chapter2);
    if (resume) game.story.load(); else game.story.save();
    const s = game.story, C = game.assets.data.chapter2;
    game.cond.set(0); game.cond.charge = 1;
    if (s.at('card') || !resume) {
      game.card = { lines: C.card, portrait: 'arnie_early_portrait', next: () => { s.go('arrive'); game.go('exterior'); }, hold: 6 };
      return game.go('card');
    }
    if (s.at('arrive')) return game.go('exterior');
    if (s.at('drive_tutorial', 'possession_drive', 'drive_free')) return game.go('drive');
    if (s.at('end')) return game.go('title');
    return game.go('garage');
  };
  game.leaveChapter = () => { game.driveDef = null; game.chapter = false; game.carStory = null; game.arnieLook = 'early'; game.cond.set(0.85); };
  window.__story = () => game.story;
  // Chapter 3: the lot (a stage), Friday's choice (a card), the optional route (the drive scene), the game
  game.startCh3 = (resume = false) => {
    game.chapter = false; game.carStory = null; game.driveDef = null; game.progress('ch3');
    game.ch3 = new Chapter3(game.assets.data.chapter3);
    if (resume) game.ch3.load(); else game.ch3.save();
    const s = game.ch3, C = s.d;
    if (!resume || s.at('card')) {
      game.card = { lines: C.card, portrait: 'arnie_early_portrait', hold: 3, next: () => {
        game.card = { lines: ['', 'A NEW ARNIE'], portrait: 'arnie_transformed_portrait', hold: 3, next: () => game.ch3Lot() };
        game.go('card');
      } };
      return game.go('card');
    }
    if (s.at('lot', 'leigh')) return game.ch3Lot();
    if (s.at('friday')) return game.ch3Friday();
    if (s.at('route')) return game.ch3Route();
    if (s.at('game')) return game.go('football');
    return game.ch3EndGame();
  };
  game.ch3Lot = () => { game.stageDef = lotStage(game, game.ch3); game.go('stage'); };
  game.ch3Route = () => { game.cond.set(0); game.cond.charge = 1; game.driveDef = routeDrive(game, game.ch3); game.go('drive'); };
  game.ch3Friday = () => {
    const s = game.ch3; s.go('friday');
    game.card = { lines: s.d.friday_card, choice: s.d.route_choice, onChoose: i => {
      s.routeTaken = i === 0; s.go(i === 0 ? 'route' : 'game'); i === 0 ? game.ch3Route() : game.go('football');
    } };
    game.go('card');
  };
  game.ch3EndGame = () => {
    const s = game.ch3; s.done = true; s.go('end'); game.driveDef = null;
    game.card = { lines: s.d.hospital_card, hold: 6, next: () => { game.card = { lines: s.d.end_card, portrait: 'arnie_transformed_portrait', hold: 9, next: () => game.startCh4(false) }; game.go('card'); } };
    game.go('card');
  };
  window.__ch3 = () => game.ch3;
  // Chapter 4: the drive-in (one scene, two sides of the glass)
  game.startCh4 = (resume = false) => {
    game.chapter = false; game.carStory = null; game.driveDef = null; game.progress('ch4');
    game.ch4 = new Chapter4(game.assets.data.chapter4);
    if (resume) game.ch4.load(); else game.ch4.save();
    const s = game.ch4;
    if (s.at('end')) return game.go('title');
    if (!resume || s.at('card')) {
      game.card = { lines: s.d.card, portrait: 'leigh_portrait', hold: 3.5, next: () => { s.go('cabin'); game.go('drivein'); } };
      return game.go('card');
    }
    return game.go('drivein');
  };
  window.__ch4 = () => game.ch4;
  // Chapter 5: the wrecking, the morning, "show me" (one garage scene, three times over)
  game.startCh5 = (resume = false) => {
    game.chapter = false; game.carStory = null; game.driveDef = null; game.progress('ch5'); game.arnieLook = 'late';
    game.ch5 = new Chapter5(game.assets.data.chapter5);
    if (resume) game.ch5.load(); else game.ch5.save();
    const s = game.ch5;
    if (s.at('end')) return game.go('title');
    if (!resume || s.at('card', 'wreck')) {
      game.card = { lines: s.d.card, portrait: 'buddy_portrait', hold: 3.5, next: () => { game.card = { lines: s.d.night_card, hold: 3.2, next: () => { s.go('wreck'); game.go('resurrection'); } }; game.go('card'); } };
      return game.go('card');
    }
    return game.go('resurrection');
  };
  window.__ch5 = () => game.ch5;
  // Chapter 6: Moochie in the alley, the station and the burning road (Arnie away; nobody at the wheel), Junkins
  game.startCh6 = (resume = false) => {
    game.chapter = false; game.carStory = null; game.driveDef = null; game.progress('ch6'); game.arnieLook = 'late';
    game.ch6 = new Chapter6(game.assets.data.chapter6);
    if (resume) game.ch6.load(); else game.ch6.save();
    const s = game.ch6;
    if (s.at('end')) return game.go('title');
    if (s.at('station')) return game.startStation();
    if (s.at('junkins')) return game.startJunkins();
    game.card = { lines: s.d.card, portrait: 'buddy_portrait', hold: 3.5, next: () => { s.go('alley'); game.go('hunt'); } };
    return game.go('card');
  };
  game.startStation = () => {
    game.chapter = false; game.carStory = null; game.driveDef = null; game.vengeancePhase = 'station'; game.cond.set(0);
    game.ch6?.go('station');
    const C = game.assets.data.chapter6;
    game.card = { lines: C.alibi_card, portrait: 'arnie_transformed_portrait', hold: 6, next: 'station' };
    game.go('card');
  };
  game.startVengeance = () => { if (!game.ch6) { game.ch6 = new Chapter6(game.assets.data.chapter6); game.ch6.strike('moochie'); } game.progress('ch6'); game.startStation(); };
  game.startJunkins = () => { game.ch6?.go('junkins'); game.cond.set(0); game.stageDef = junkinsStage(game, game.ch6); game.go('stage'); };
  window.__ch6 = () => game.ch6;
  // Chapter 7: the last ride, Darnell's den, Junkins at Darnell's, LeBay's yard
  game.startCh7 = (resume = false) => {
    game.chapter = false; game.carStory = null; game.driveDef = null; game.progress('ch7'); game.arnieLook = 'late'; game.cond.set(0);
    game.ch7 = new Chapter7(game.assets.data.chapter7);
    if (resume) game.ch7.load(); else game.ch7.save();
    const s = game.ch7, C = s.d;
    if (s.at('end')) return game.go('title');
    if (s.at('den')) { game.card = { lines: C.den_card, hold: 3, next: 'den' }; return game.go('card'); }
    if (s.at('morning')) return game.startCh7Morning();
    if (s.at('lebay')) return game.startCh7Lebay();
    game.card = { lines: C.card, portrait: 'dennis_portrait', hold: 3.5, next: () => {
      game.card = { lines: C.nye_card, hold: 3.5, next: () => { s.go('ride'); game.driveDef = rideDrive(game, s); game.go('drive'); } }; game.go('card'); } };
    return game.go('card');
  };
  game.startCh7Morning = () => {
    const s = game.ch7; s.go('morning');
    game.card = { lines: s.d.morning_card, portrait: 'darnell_portrait', hold: 5, next: () => { game.stageDef = morningStage(game, s); game.go('stage'); } };
    game.go('card');
  };
  game.startCh7Lebay = () => {
    const s = game.ch7; s.go('lebay');
    game.card = { lines: s.d.lebay_card, portrait: 'lebay_portrait', hold: 3, next: () => { game.stageDef = lebayStage7(game, s); game.go('stage'); } };
    game.go('card');
  };
  window.__ch7 = () => game.ch7;
  // Chapter 8: the final showdown at Darnell's. You are Leigh, then Dennis in the loader.
  game.startCh8 = (resume = false) => {
    game.chapter = false; game.carStory = null; game.driveDef = null; game.progress('ch8'); game.arnieLook = 'late'; game.cond.set(0);
    game.ch8 = new Chapter8(game.assets.data.chapter8);
    if (resume) game.ch8.load(); else game.ch8.save();
    const s = game.ch8, C = s.d;
    if (s.at('end')) return game.go('title');
    if (s.at('leigh', 'loader', 'finish')) { if (s.at('finish')) s.go('loader'); return game.go('showdown'); }
    game.card = { lines: C.card, portrait: 'leigh_portrait', hold: 3.5, next: () => {
      game.card = { lines: C.night_card, hold: 3.5, next: () => { s.go('in'); game.go('showdown'); } }; game.go('card'); } };
    return game.go('card');
  };
  window.__ch8 = () => game.ch8;
  // Epilogue: the salvage yard, the press, the last image, the credits
  game.startEpilogue = (resume = false) => {
    game.chapter = false; game.carStory = null; game.driveDef = null; game.progress('ep'); game.cond.set(0);
    game.epilogue = new Epilogue(game.assets.data.epilogue);
    if (resume) game.epilogue.load(); else game.epilogue.save();
    const s = game.epilogue;
    if (s.at('end')) return game.go('title');
    game.card = { lines: s.d.card, hold: 4, next: () => { s.go('yard'); game.go('epilogue'); } };
    return game.go('card');
  };
  const start = location.hash.slice(1);
  if (start === 'vengeance') game.startVengeance(); else if (start === 'chapter6') game.startCh6(true); else if (start === 'chapter7') game.startCh7(true); else if (start === 'chapter8') game.startCh8(true); else if (start === 'epilogue') game.startEpilogue(false); else if (start === 'chapter5') game.startCh5(true); else if (start === 'chapter4') game.startCh4(true); else if (start === 'chapter3') game.startCh3(true); else if (start === 'chapter2') game.startChapter(true); else if (start === 'chapter1') game.startCh1(true); else if (start === 'prologue') game.startPrologue();
  else game.go(game.scenes[start] && !['card', 'exterior', 'stage', 'football', 'vengeance', 'drivein', 'resurrection', 'hunt', 'den', 'showdown', 'epilogue'].includes(start) ? start : 'title');
  document.getElementById('boot').remove();
  requestAnimationFrame(frame);
})();
