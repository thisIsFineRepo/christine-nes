// NES-style abstract pad: up down left right A B select start (+ dev keys). Keyboard + gamepad.
// Remappable; stored in localStorage. Simulation reads only this pad, never raw devices.
export const BUTTONS = ['up', 'down', 'left', 'right', 'a', 'b', 'select', 'start'];
// Keyboard layout for a browser game: arrows/WASD move; SPACE or ENTER is the action button (A);
// X backs out (B); R regenerates (SELECT); ESC pauses (START). The first key listed is the one prompts name.
export const DEFAULT_KEYS = {
  up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'], left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'],
  a: ['Space', 'Enter', 'KeyK'], b: ['KeyX', 'KeyZ', 'KeyJ'], select: ['KeyR', 'ShiftLeft', 'ShiftRight'], start: ['Escape', 'KeyP'],
};
const KEY_STORE = 'christine.keys.v2';   // v1 stored the old NES-emulator layout; start everyone on the new one
// On-screen prompts write buttons as tokens ({A}, {B}, {SELECT}, {START}, {GAS}, {BRAKE}); gfx.text swaps in
// the name of whatever the player is actually using: the key on a keyboard, the NES name on a gamepad.
const KEY_NAMES = { Space: 'SPACE', Enter: 'ENTER', Escape: 'ESC', ShiftLeft: 'SHIFT', ShiftRight: 'SHIFT', Backspace: 'BACKSPACE', Tab: 'TAB' };
export const keyName = code => KEY_NAMES[code] || code.replace(/^Key|^Digit/, '').replace(/^Arrow/, '').toUpperCase();
export const LABELS = { mode: 'keys', keys: DEFAULT_KEYS };
const PAD_NAMES = { A: 'A', B: 'B', SELECT: 'SELECT', START: 'START', GAS: 'A', BRAKE: 'B' };
export function K(str) {
  return String(str).replace(/\{(A|B|SELECT|START|GAS|BRAKE)\}/g, (_, t) => {
    if (LABELS.mode === 'pad') return PAD_NAMES[t];
    if (t === 'GAS') return keyName(LABELS.keys.up[0]);
    if (t === 'BRAKE') return keyName(LABELS.keys.down[0]);
    return keyName(LABELS.keys[t.toLowerCase()][0]);
  });
}
export class Input {
  constructor(storage = globalThis.localStorage) {
    this.storage = storage;
    this.keys = this.load(); LABELS.keys = this.keys;
    this.down = new Set();
    this.tapped = new Set();   // keys pressed since the last poll: a tap shorter than a frame still counts
    this.virtual = new Set(); this.vtapped = new Set();   // buttons held / tapped on the touch controller or by a click
    this.state = {}; this.prev = {};
    for (const b of BUTTONS) { this.state[b] = false; this.prev[b] = false; }
    this.devPressed = new Set();
    this.deadzone = 0.35;
    this.axis = { x: 0, y: 0 };
  }
  load() { try { return { ...DEFAULT_KEYS, ...JSON.parse(this.storage?.getItem(KEY_STORE) || '{}') }; } catch { return { ...DEFAULT_KEYS }; } }
  remap(button, codes) { this.keys[button] = codes; LABELS.keys = this.keys; this.storage?.setItem(KEY_STORE, JSON.stringify(this.keys)); }
  attach(target) {
    target.addEventListener('keydown', e => {
      if (!this.down.has(e.code)) this.devPressed.add(e.code);
      this.down.add(e.code); this.tapped.add(e.code); LABELS.mode = 'keys';
      if (Object.values(this.keys).flat().includes(e.code)) e.preventDefault();
    });
    target.addEventListener('keyup', e => this.down.delete(e.code));
    target.addEventListener('blur', () => this.down.clear());
  }
  poll(gamepads = globalThis.navigator?.getGamepads?.() || []) {
    for (const b of BUTTONS) this.prev[b] = this.state[b];
    const s = {};
    for (const b of BUTTONS) s[b] = this.keys[b].some(k => this.down.has(k) || this.tapped.has(k)) || this.virtual.has(b) || this.vtapped.has(b);
    this.tapped.clear(); this.vtapped.clear();
    this.axis = { x: (s.right ? 1 : 0) - (s.left ? 1 : 0), y: (s.down ? 1 : 0) - (s.up ? 1 : 0) };
    for (const gp of gamepads) {
      if (!gp) continue;
      const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
      const B = i => gp.buttons[i]?.pressed;
      if (ax < -this.deadzone || B(14)) s.left = true;
      if (ax > this.deadzone || B(15)) s.right = true;
      if (ay < -this.deadzone || B(12)) s.up = true;
      if (ay > this.deadzone || B(13)) s.down = true;
      if (gp.buttons.some(b => b?.pressed) || Math.hypot(ax, ay) > this.deadzone) LABELS.mode = 'pad';
      if (B(0)) s.a = true; if (B(1) || B(2)) s.b = true; if (B(8) || B(4)) s.select = true; if (B(9)) s.start = true;
      if (Math.hypot(ax, ay) > this.deadzone) this.axis = { x: ax, y: ay };
    }
    this.raw = s;
    this.apply();
  }
  // Possession: a script can take the pad. The player's real presses are still read (this.raw) so the HUD
  // can show them being ignored, but the game only ever sees the script's buttons.
  apply() {
    if (!this.script) { this.state = { ...this.raw }; return; }
    const f = this.script() || {};
    const forced = {}; for (const btn of BUTTONS) forced[btn] = !!f[btn];
    this.axis = { x: (forced.right ? 1 : 0) - (forced.left ? 1 : 0), y: (forced.down ? 1 : 0) - (forced.up ? 1 : 0) };
    this.state = forced;
  }
  // on-screen controls: press/release a button by name (up, down, left, right, a, b, select, start)
  vpress(b) { if (!this.virtual.has(b)) this.vtapped.add(b); this.virtual.add(b); LABELS.mode = 'pad'; }
  vrelease(b) { this.virtual.delete(b); }
  vtap(b) { this.vtapped.add(b); }
  lock(script) { this.script = script; }
  unlock() { this.script = null; }
  get locked() { return !!this.script; }
  rawHeld(b) { return !!this.raw?.[b]; }
  held(b) { return this.state[b]; }
  pressed(b) { return this.state[b] && !this.prev[b]; }
  released(b) { return !this.state[b] && this.prev[b]; }
  dev(code) { const had = this.devPressed.has(code); return had; }
  endFrame() { this.devPressed.clear(); }
}
