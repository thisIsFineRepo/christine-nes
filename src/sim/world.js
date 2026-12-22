// Route world: surfaces + solids from level JSON (never from pixels), collisions, oncoming van.
import { obbVsObb, obbVsCircle, rectToObb, panelFromNormal } from './geometry.js';

export function roadQuery(points) {
  const segs = []; let acc = 0;
  for (let i = 0; i + 1 < points.length; i++) {
    const [x0, y0] = points[i], [x1, y1] = points[i + 1];
    const len = Math.hypot(x1 - x0, y1 - y0);
    segs.push({ x0, y0, x1, y1, len, s0: acc }); acc += len;
  }
  return {
    total: acc,
    nearest(x, y) {
      let best = { d: Infinity };
      for (const g of segs) {
        const dx = g.x1 - g.x0, dy = g.y1 - g.y0;
        const t = Math.max(0, Math.min(1, ((x - g.x0) * dx + (y - g.y0) * dy) / (g.len * g.len)));
        const px = g.x0 + dx * t, py = g.y0 + dy * t, d = Math.hypot(x - px, y - py);
        if (d < best.d) best = { d, s: g.s0 + t * g.len };
      }
      return best;
    },
    at(s) {
      s = Math.max(0, Math.min(acc - 0.001, s));
      for (const g of segs) if (s <= g.s0 + g.len) { const t = (s - g.s0) / g.len; return { x: g.x0 + (g.x1 - g.x0) * t, y: g.y0 + (g.y1 - g.y0) * t, tx: (g.x1 - g.x0) / g.len, ty: (g.y1 - g.y0) / g.len }; }
      return null;
    },
  };
}

export class World {
  constructor(level, handling) {
    this.level = level; this.h = handling;
    this.road = roadQuery(level.road.points);
    this.rects = level.solids.map(s => ({ ...s, obb: rectToObb(s) }));
    this.circles = [
      ...level.trees.map(([x, y]) => ({ x, y, r: 6, kind: 'tree' })),
      ...level.lamps.map(l => ({ x: l.x, y: l.y, r: 2.5, kind: 'lamp' })),
    ];
    this.van = null;
    const v = level.obstacles?.[0];
    if (v) this.van = { def: v, s: v.start_s, active: false, pause: 0, x: 0, y: 0, a: 0, l: v.length, w: v.width, honk: 0 };
    this.placeVan();
  }
  surfaceAt(x, y) {
    const { width, gutter, sidewalk } = this.level.road;
    const d = this.road.nearest(x, y).d, hw = width / 2;
    const k = d < hw ? 'road' : d < hw + gutter ? 'gutter' : d < hw + gutter + sidewalk ? 'sidewalk' : 'lawn';
    return { kind: k, ...this.level.surfaces[k] };
  }
  placeVan() {
    const v = this.van; if (!v) return;
    const p = this.road.at(v.s);
    const lane = v.def.lane * v.def.dir * -1; // stay on the van's own right-hand side
    v.x = p.x - p.ty * lane; v.y = p.y + p.tx * lane;
    v.a = Math.atan2(p.ty * v.def.dir, p.tx * v.def.dir);
  }
  updateVan(dt, car) {
    const v = this.van; if (!v) return;
    if (!v.active) {
      const cs = this.road.nearest(car.x, car.y).s;
      if (Math.abs(cs - v.s) < v.def.trigger_distance) { v.active = true; v.honk = 0.6; }
      return;
    }
    if (v.pause > 0) { v.pause -= dt; return; }
    // a careful milkman: hold position (and lean on the horn) if the car blocks the lane ahead
    const fx = Math.cos(v.a), fy = Math.sin(v.a), dx = car.x - v.x, dy = car.y - v.y;
    const ahead = dx * fx + dy * fy, side = Math.abs(-dx * fy + dy * fx);
    if (ahead > 0 && ahead < 52 && side < 22) { v.blocked = (v.blocked || 0) + dt; if (v.blocked > 1.5) { v.honk = 0.6; v.blocked = 0; } return; }
    v.s += v.def.dir * v.def.speed * dt;
    if (v.s < 0) v.s = this.road.total - 1;
    this.placeVan();
  }
  // Move the car with substeps and resolve against solids. Returns impact events.
  integrate(car, dt) {
    const impacts = [];
    const dist = Math.hypot(car.vx, car.vy) * dt;
    const n = Math.max(1, Math.ceil(dist / this.h.christine.substepPx));
    for (let i = 0; i < n; i++) {
      car.x += (car.vx * dt) / n; car.y += (car.vy * dt) / n;
      this.resolve(car, impacts);
    }
    return impacts;
  }
  resolve(car, impacts) {
    const [W, H] = this.level.size;
    const o = car.obb();
    const hits = [];
    for (const r of this.rects) { const m = obbVsObb(o, r.obb); if (m) hits.push({ ...m, what: r.type }); }
    for (const c of this.circles) {
      if (Math.abs(c.x - car.x) > 40 || Math.abs(c.y - car.y) > 40) continue;
      const m = obbVsCircle(o, c.x, c.y, c.r); if (m) hits.push({ ...m, what: c.kind });
    }
    if (this.van) { const m = obbVsObb(o, { x: this.van.x, y: this.van.y, a: this.van.a, l: this.van.l, w: this.van.w }); if (m) hits.push({ ...m, what: 'van' }); }
    // world bounds behave like a solid wall of trees
    if (car.x < 12) hits.push({ nx: 1, ny: 0, depth: 12 - car.x, what: 'edge' });
    if (car.x > W - 12) hits.push({ nx: -1, ny: 0, depth: car.x - (W - 12), what: 'edge' });
    if (car.y < 12) hits.push({ nx: 0, ny: 1, depth: 12 - car.y, what: 'edge' });
    if (car.y > H - 12) hits.push({ nx: 0, ny: -1, depth: car.y - (H - 12), what: 'edge' });
    for (const h of hits) {
      car.x += h.nx * (h.depth + 0.01); car.y += h.ny * (h.depth + 0.01);
      const vn = car.vx * h.nx + car.vy * h.ny;
      if (vn < 0) {
        const e = h.what === 'van' ? this.h.van.restitution : this.h.christine.restitution;
        car.vx -= (1 + e) * vn * h.nx; car.vy -= (1 + e) * vn * h.ny;
        // scrub tangential speed a little
        const tx = -h.ny, ty = h.nx, vt = car.vx * tx + car.vy * ty;
        car.vx -= vt * 0.18 * tx; car.vy -= vt * 0.18 * ty;
        // yaw kick from off-centre contact makes the long body swing
        const [fx, fy] = car.fwd;
        car.a += (fx * h.ny - fy * h.nx) * Math.min(0.25, -vn * 0.0025);
        const strength = -vn;
        impacts.push({ strength, panel: panelFromNormal(car.a, h.nx, h.ny), what: h.what, x: car.x - h.nx * 10, y: car.y - h.ny * 10 });
        if (h.what === 'van' && this.van) { this.van.pause = this.h.van.pauseAfterHit; this.van.honk = 0.8; }
      }
    }
  }
  checkpointAt(x, y) {
    return this.level.checkpoints.find(c => Math.hypot(c.x - x, c.y - y) < c.r) || null;
  }
}
