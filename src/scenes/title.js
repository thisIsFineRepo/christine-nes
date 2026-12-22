// Cinematic title: the Fury emerges from a black garage under one bulb, quad lamps ignite, chrome CHRISTINE
// lettering. No people on this screen: just her. Left alone, she blinks her lamps now and then.
import { Chapter2 } from '../story/chapter2.js';
import { fadeLayer, bayer } from '../engine/gfx.js';

// left alone on the title, every BLINK_EVERY seconds her lamps go out for a beat and come back
const BLINK_AT = 9, BLINK_EVERY = 7;
export class TitleScene {
  constructor(game) { this.g = game; this.t = 0; this.menu = false; this.sel = 0; this.lampsOn = false; this.glints = []; }
  enter() { this.t = 0; this.sel = 0; this.sub = null; this.menu = false; this.lampsOn = false; this.g.audio.play('night'); }
  update(dt, input) {
    this.t += dt;
    if (!this.lampsOn && this.t > 2.0) { this.lampsOn = true; this.g.audio.sfx('lamps'); }
    if (this.t > 2.6 && Math.random() < dt * 6) this.glints.push({ x: 48 + Math.random() * 180, y: 22 + Math.random() * 40, t: 0 });
    this.glints = this.glints.filter(gl => (gl.t += dt) < 0.4);
    if (!this.menu) {
      if (input.pressed('start') || input.pressed('a')) {
        if (this.t < 3.2) { this.t = 3.2; this.lampsOn = true; }   // one press skips the intro and opens the menu
        this.menu = true; this.g.audio.sfx('confirm');
      }
      return;
    }
    const items = this.items();
    if (input.pressed('up')) { this.sel = (this.sel + items.length - 1) % items.length; this.g.audio.sfx('blip'); }
    if (input.pressed('down') || input.pressed('select')) { this.sel = (this.sel + 1) % items.length; this.g.audio.sfx('blip'); }
    if (input.pressed('b') && this.sub) { this.sub = null; this.sel = 0; this.g.audio.sfx('blip'); return; }
    if (input.pressed('start') || input.pressed('a')) {
      this.g.audio.sfx('confirm');
      const id = items[this.sel][0], G = this.g;
      if (id === 'new') G.startPrologue();
      else if (id === 'cont') G.continueGame();
      else if (id === 'chapters') { this.sub = 'chapters'; this.sel = 0; }
      else if (id === 'back') { this.sub = null; this.sel = 0; }
      else if (id === 'pro') G.startPrologue();
      else if (id === 'ch1') G.startCh1(false);
      else if (id === 'ch2') G.startChapter(false);
      else if (id === 'ch3') G.startCh3(false);
      else if (id === 'ch4') G.startCh4(false);
      else if (id === 'ch5') G.startCh5(false);
      else if (id === 'ch6') G.startCh6(false);
      else if (id === 'ch7') G.startCh7(false);
      else if (id === 'ch8') G.startCh8(false);
      else if (id === 'ep') G.startEpilogue(false);
      else if (id === 'controls') {
        const touch = document.body.classList.contains('touch');
        G.card = touch
          ? { lines: ['CONTROLS', '', ...['MOVE / STEER    LEFT THUMBSTICK', 'ACTION / GAS    A', 'BACK / BRAKE    B', 'REGENERATE      HOLD SELECT', 'PAUSE / MENU    II (TOP LEFT)'].map(l => l.padEnd(30)), '', 'TAP THE PICTURE TO GO ON', 'THUMB BETWEEN B AND A: BOTH'], hold: 120, next: 'title' }
          : { lines: ['CONTROLS', '', ...['MOVE / STEER    ARROWS OR WASD', 'ACTION / GAS    SPACE OR ENTER', 'BACK / BRAKE    X', 'REGENERATE      HOLD R', 'PAUSE / MENU    ESC'].map(l => l.padEnd(30)), '', 'DRIVING: UP GAS, DOWN BRAKE', 'GAMEPADS USE THE NES LAYOUT'], hold: 120, next: 'title' };
        G.go('card');
      }
      else if (id === 'bench') { G.leaveChapter(); G.go('garage'); }
      else if (id === 'drive') { G.leaveChapter(); G.go('drive'); }
      else if (id === 'art') window.open('inspector.html', '_blank');
    }
  }
  items() {
    if (this.sub === 'chapters') return [['pro', 'PROLOGUE - DETROIT, 1957'], ['ch1', '1 - THE GIRL WITH FOUR HEADLIGHTS'], ['ch2', "2 - DARNELL'S AUTO WRECKING"], ['ch3', '3 - A NEW ARNIE'], ['ch4', '4 - UNDER THE DRIVE-IN LIGHTS'], ['ch5', '5 - THE RESURRECTION'], ['ch6', '6 - NIGHT VENGEANCE'], ['ch7', '7 - THE LAST RIDE'], ['ch8', "8 - DARNELL'S: FINAL SHOWDOWN"], ['ep', 'EPILOGUE'], ['back', 'BACK']];
    const p = this.g.progress?.(), it = [['new', 'NEW GAME']];
    let finished = false; try { finished = p === 'ep' && JSON.parse(localStorage.getItem('christine.epilogue') || '{}').done; } catch {}
    if (p && !finished && (p !== 'ch2' || Chapter2.hasSave())) it.push(['cont', 'CONTINUE']);
    return [...it, ['chapters', 'CHAPTER SELECT'], ['controls', 'CONTROLS'], ['bench', 'REGENERATION BENCH'], ['drive', 'FREE DRIVE - ROCKBRIDGE']];   // the art inspector is still at inspector.html, just not on the menu
  }
  draw(gfx) {
    const c = gfx.ctx, A = this.g.assets, t = this.t;
    A.draw(c, 'title_backdrop', 0, 0, 0);
    const blink = t > BLINK_AT && (t - BLINK_AT) % BLINK_EVERY < 0.35 && Math.floor(t * 12) % 2;
    // headlamp throw across the floor (ordered dither, quantised)
    if (this.lampsOn && !blink) {
      const flick = t < 2.4 ? (Math.floor(t * 20) % 3 ? 1 : 0.2) : 1;
      c.fillStyle = '#2c3556';
      for (let y = 196; y < 240; y++) for (let x = 0; x < 256; x++) {
        const k = (y - 196) / 44, cx1 = 128 - 46 - k * 40, cx2 = 128 + 46 + k * 40, wdt = 10 + k * 40;
        const l = Math.max(0, 1 - Math.min(Math.abs(x - cx1), Math.abs(x - cx2)) / wdt) * flick * (1 - k * 0.4);
        if (bayer(x, y) < l * 0.6) c.fillRect(x, y, 1, 1);
      }
    }
    // car emerges from the dark: dithered reveal
    A.draw(c, 'christine_front', 0, 128, 197);
    const reveal = Math.min(16, Math.floor((t / 1.8) * 16));
    if (reveal < 16) c.drawImage(fadeLayer(16 - reveal), 0, 117, 256, 82, 0, 117, 256, 82);
    if (this.lampsOn && !blink && (t > 2.4 || Math.floor(t * 20) % 3)) A.draw(c, 'christine_front', 1, 128, 197);
    // floor reflection: mirrored and broken up
    // title word
    if (t > 2.2) {
      const img = A.img('title_word');
      const drop = Math.max(0, Math.round((2.7 - t) * 60));
      c.drawImage(img, Math.floor((256 - img.width) / 2), 24 - drop);
    }
    for (const gl of this.glints) A.draw(c, 'fx_glints', A.animFrame('fx_glints', 'twinkle', gl.t * 1000), gl.x, gl.y);
    if (t > 2.8) {
      gfx.text('ROCKBRIDGE, CALIFORNIA', 128, 74, '#b4c0c3', { align: 'center' });
      gfx.text('1978', 128, 84, '#637283', { align: 'center' });
    }
    if (t > 3.0 && !this.menu && Math.floor(t * 2) % 2) gfx.text('PRESS {A}', 128, 214, '#fbfcf6', { align: 'center' });
    if (this.menu) {
      const items = this.items();
      const y0 = 236 - items.length * 9;
      c.fillStyle = '#07080fcc'; c.fillRect(22, y0 - 3, 228, items.length * 9 + 4);
      items.forEach(([, s], i) => gfx.text((i === this.sel ? '> ' : '  ') + s, 28, y0 + i * 9, i === this.sel ? '#e35042' : '#b4c0c3'));
    }
    gfx.text('FAN PROJECT - NOT FOR SALE', 128, 2, '#344357', { align: 'center', shadow: null });
    if (t < 0.6) c.drawImage(fadeLayer(Math.round((1 - t / 0.6) * 16)), 0, 0);
  }
}
