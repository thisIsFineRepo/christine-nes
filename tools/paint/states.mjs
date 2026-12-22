// Panel-level condition definitions shared by every Christine painter (side, overhead, front).
// One source of truth so garage art, road art and rebuild frames agree panel-for-panel.
export const PANELS = ['bumper', 'fender', 'hood', 'side', 'glass', 'roof', 'fin', 'lights', 'chrome', 'tire', 'scratch'];

const zero = () => Object.fromEntries(PANELS.map(k => [k, 0]));
const st = (o = {}, strain = {}, phase = 0) => ({ ...zero(), dull: 0, rust: 0, primer: 0, ...o, strain: { ...strain }, phase });

export const STATES = {
  pristine: st(),
  light: st({ bumper: 0.35, side: 0.3, scratch: 0.45, chrome: 0.25, glass: 0.15, fin: 0.1 }),
  damaged: st({ bumper: 0.7, fender: 0.45, hood: 0.5, side: 0.6, glass: 0.55, lights: 0.5, fin: 0.35, chrome: 0.55, scratch: 0.75, roof: 0.2 }),
  mangled: st({ bumper: 1, fender: 1, hood: 1, side: 1, glass: 1, lights: 1, fin: 1, chrome: 1, scratch: 1, roof: 1, tire: 1 }),
  neglected: st({ dull: 1, rust: 1, chrome: 0.6, tire: 0.8, glass: 0.3, lights: 0.35, scratch: 0.35 }),
  restoring: st({ rust: 0.2, primer: 1, chrome: 0.35 }),
  // Chapter 2: door repainted, new grille and lamp in; the hood is still in primer
  restoring2: st({ primer: 0.5, chrome: 0.1, scratch: 0.15 }),
};

const M = STATES.mangled;
// Regeneration: 8 aligned frames, mangled -> pristine (ART-BIBLE order). `strain` marks the panel
// being forced back into shape this frame (sheen ripple + seam glint), fading on panels just finished.
// Frame 0 == mangled, frame 7 == pristine (exact).
export const REBUILD = [
  st({ ...M }),
  st({ ...M, bumper: 0.45, fender: 0.8 }, { bumper: 1, fender: 0.55, lights: 0.25 }, 1),
  st({ ...M, bumper: 0, fender: 0.15, hood: 0.3 }, { bumper: 0.45, fender: 1, hood: 1, tire: 0.6 }, 2),
  st({ ...M, bumper: 0, fender: 0, hood: 0, side: 0.35, tire: 0, scratch: 0.8 }, { fender: 0.35, hood: 0.45, side: 1, tire: 1 }, 3),
  st({ ...M, bumper: 0, fender: 0, hood: 0, side: 0, tire: 0, glass: 0.25, roof: 0.4, scratch: 0.6 }, { side: 0.5, glass: 1, roof: 0.8 }, 4),
  st({ ...M, bumper: 0, fender: 0, hood: 0, side: 0, tire: 0, glass: 0, roof: 0, fin: 0, chrome: 0.35, scratch: 0.4 }, { glass: 0.35, roof: 1, fin: 1, chrome: 1, side: 0.25 }, 5),
  st({ lights: 0, scratch: 0.1, chrome: 0 }, { lights: 1, chrome: 0.4, bumper: 0.25, fender: 0.25, hood: 0.25, side: 0.25, fin: 0.3, roof: 0.3, glass: 0.2 }, 6),
  st(),
];
export const REBUILD_LABELS = [
  'mangled', 'bumper straightens', 'hood & fender rise', 'side panels smooth',
  'glass returns', 'panels & chrome realign', 'lights & sheen return', 'pristine',
];

// Overhead road sheet rows (16 headings each).
export const DRIVE_ROWS = [
  ['pristine', STATES.pristine],
  ['light', STATES.light],
  ['damaged', STATES.damaged],
  ['mangled', STATES.mangled],
  ...REBUILD.slice(1, 7).map((s, i) => [`rebuild_${i + 1}`, s]),
  ['burning', 'burning'], // scorched body under the fire layer (painted by burning.mjs)
];
