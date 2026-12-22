// Christine's own driving: follow the level's road polyline with a lookahead point. Returns pad buttons,
// the same thing a player would press, so possession goes through the normal Input -> Vehicle path.
export function nearestOnPath(pts, x, y) {
  let best = { d: Infinity, i: 0, u: 0 };
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L2));
    const d = Math.hypot(ax + dx * u - x, ay + dy * u - y);
    if (d < best.d) best = { d, i, u };
  }
  return best;
}
export function pointAhead(pts, i, u, dist) {
  let [x, y] = [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u];
  while (i < pts.length - 1) {
    const [bx, by] = pts[i + 1], seg = Math.hypot(bx - x, by - y);
    if (seg >= dist) return [x + ((bx - x) / seg) * dist, y + ((by - y) / seg) * dist];
    dist -= seg; x = bx; y = by; i++;
  }
  return [x, y];
}
export function autopilot(car, pts, { lookahead = 70, maxSpeed = 210, deadband = 0.06 } = {}) {
  const n = nearestOnPath(pts, car.x, car.y);
  const [tx, ty] = pointAhead(pts, n.i, n.u, lookahead + Math.max(0, car.speed) * 0.15);
  const [fx, fy] = [Math.cos(car.a), Math.sin(car.a)];
  const dx = tx - car.x, dy = ty - car.y, cross = fx * dy - fy * dx, dot = fx * dx + fy * dy;
  const err = Math.atan2(cross, dot);
  const pad = {};
  if (err > deadband) pad.right = true; else if (err < -deadband) pad.left = true;
  if (car.speed < maxSpeed * (1 - Math.min(0.5, Math.abs(err)))) pad.a = true;
  else if (car.speed > maxSpeed * 1.1) pad.b = true;
  return pad;
}
