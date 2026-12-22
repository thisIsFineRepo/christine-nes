// Diegetic dash: speedometer (left), the car's own AM radio as the regeneration charge dial (centre),
// and four body-condition lamps (right). Drawn over dash.png from the manifest.
export function drawDash(game, gfx, { speed = 0, cond, mending = false, y = 216 }) {
  const c = gfx.ctx, A = game.assets;
  A.draw(c, 'ui_dash', 0, 0, y);
  // speedometer: horizontal ribbon, period-correct
  const mph = Math.round(Math.abs(speed) * 0.55);
  c.fillStyle = '#11152a'; c.fillRect(10, y + 6, 70, 13);
  gfx.text(`${String(mph).padStart(3, ' ')} MPH`, 12, y + 6, '#e6edf2', { shadow: null });
  for (let i = 0; i <= 10; i++) { c.fillStyle = i % 5 ? '#55617e' : '#b9c4d2'; c.fillRect(12 + i * 6, y + 14, 1, 1); }
  const w = Math.min(64, Math.round(mph * 0.6));
  for (let i = 0; i < w; i++) { c.fillStyle = i > 48 ? '#d8402e' : i > 32 ? '#d0913a' : '#33aca4'; c.fillRect(12 + i, y + 15, 1, 3); }
  // radio dial needle = charge (station drifts when mending)
  const ch = cond.charge;
  const jitter = mending ? Math.round(Math.sin(game.time * 47) * 1.5) : 0;
  const nx = 100 + Math.round(ch * 55) + jitter;
  c.fillStyle = '#d8402e'; c.fillRect(nx, y + 7, 1, 11);
  c.fillStyle = '#fff3c2'; c.fillRect(nx, y + 7, 1, 1);
  // dial glow: available / mending / empty
  const avail = ch > game.assets.data.handling.regen.minCharge && cond.damage > 0;
  if (mending || (avail && Math.floor(game.time * 2) % 2)) {
    c.fillStyle = mending ? '#ffab8a' : '#f3c66e';
    c.fillRect(98, y + 6, 60, 1);
  }
  // condition lamps (FRONT, LEFT, RIGHT, REAR)
  const lamps = [['F', cond.panels.front], ['L', cond.panels.left], ['R', cond.panels.right], ['B', cond.panels.rear]];
  lamps.forEach(([k, v], i) => {
    const lx = 180 + i * 17 + 2;
    const col = v > 0.66 ? '#d8402e' : v > 0.3 ? '#d0913a' : v > 0.05 ? '#f3c66e' : '#33aca4';
    c.fillStyle = '#07080f'; c.fillRect(lx, y + 7, 9, 7);
    c.fillStyle = mending ? (Math.floor(game.time * 12 + i) % 2 ? '#bfe8ff' : col) : col; c.fillRect(lx + 1, y + 8, 7, 5);
    c.fillStyle = '#fbfcf6'; c.fillRect(lx + 1, y + 8, 2, 1);
    gfx.text(k, lx + 2, y + 15 - 1, '#8592a8', { shadow: null });
  });
}
