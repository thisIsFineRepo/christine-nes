// Collision geometry: oriented boxes vs boxes/circles via SAT. Pure math, unit-testable.
export function obbCorners(o) {
  const c = Math.cos(o.a), s = Math.sin(o.a), hl = o.l / 2, hw = o.w / 2;
  return [[hl, hw], [hl, -hw], [-hl, -hw], [-hl, hw]].map(([u, v]) => [o.x + u * c - v * s, o.y + u * s + v * c]);
}
const axesOf = o => [[Math.cos(o.a), Math.sin(o.a)], [-Math.sin(o.a), Math.cos(o.a)]];
const project = (pts, [ax, ay]) => { let mn = Infinity, mx = -Infinity; for (const [x, y] of pts) { const d = x * ax + y * ay; if (d < mn) mn = d; if (d > mx) mx = d; } return [mn, mx]; };

// Returns {nx, ny, depth} pushing A out of B, or null.
export function obbVsObb(A, B) {
  const pa = obbCorners(A), pb = obbCorners(B);
  let best = null;
  for (const ax of [...axesOf(A), ...axesOf(B)]) {
    const [a0, a1] = project(pa, ax), [b0, b1] = project(pb, ax);
    const o = Math.min(a1, b1) - Math.max(a0, b0);
    if (o <= 0) return null;
    if (!best || o < best.depth) {
      const ca = (a0 + a1) / 2, cb = (b0 + b1) / 2;
      const sgn = ca < cb ? -1 : 1;
      best = { nx: ax[0] * sgn, ny: ax[1] * sgn, depth: o };
    }
  }
  return best;
}
export const rectToObb = r => ({ x: r.x + r.w / 2, y: r.y + r.h / 2, l: r.w, w: r.h, a: 0 });

export function obbVsCircle(A, cx, cy, r) {
  const c = Math.cos(A.a), s = Math.sin(A.a);
  const dx = cx - A.x, dy = cy - A.y;
  const lu = dx * c + dy * s, lv = -dx * s + dy * c;
  const qu = Math.max(-A.l / 2, Math.min(A.l / 2, lu)), qv = Math.max(-A.w / 2, Math.min(A.w / 2, lv));
  const du = lu - qu, dv = lv - qv, d = Math.hypot(du, dv);
  if (d >= r) return null;
  if (d < 1e-6) { // centre inside box: push along the shallowest local axis
    const pu = A.l / 2 - Math.abs(lu), pv = A.w / 2 - Math.abs(lv);
    const [nu, nv, depth] = pu < pv ? [-Math.sign(lu) || -1, 0, pu + r] : [0, -Math.sign(lv) || -1, pv + r];
    return { nx: nu * c - nv * s, ny: nu * s + nv * c, depth };
  }
  const nu = -du / d, nv = -dv / d;
  return { nx: nu * c - nv * s, ny: nu * s + nv * c, depth: r - d };
}

// Which panel of the car took the hit, from the world-space push normal.
export function panelFromNormal(a, nx, ny) {
  const c = Math.cos(a), s = Math.sin(a);
  const lu = -(nx * c + ny * s), lv = -(-nx * s + ny * c); // direction from car centre toward contact
  if (Math.abs(lu) >= Math.abs(lv)) return lu > 0 ? 'front' : 'rear';
  return lv > 0 ? 'right' : 'left';
}
