// Paints an overhead night-route map image from level JSON (geometry lives in the JSON, not the pixels).
import { Pix, bayer, hash2 } from '../lib/pix.mjs';
import { P } from '../lib/palette.mjs';
import { GLYPHS } from './font.mjs';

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
        let t = ((x - g.x0) * dx + (y - g.y0) * dy) / (g.len * g.len);
        t = Math.max(0, Math.min(1, t));
        const px = g.x0 + dx * t, py = g.y0 + dy * t, d = Math.hypot(x - px, y - py);
        if (d < best.d) best = { d, s: g.s0 + t * g.len, side: Math.sign(dx * (y - g.y0) - dy * (x - g.x0)) || 1, tx: dx / g.len, ty: dy / g.len, px, py };
      }
      return best;
    },
    at(s) { // point + tangent at arc length s
      s = Math.max(0, Math.min(acc - 0.001, s));
      for (const g of segs) if (s <= g.s0 + g.len) { const t = (s - g.s0) / g.len; return { x: g.x0 + (g.x1 - g.x0) * t, y: g.y0 + (g.y1 - g.y0) * t, tx: (g.x1 - g.x0) / g.len, ty: (g.y1 - g.y0) / g.len }; }
    },
  };
}

function text(img, str, x, y, c) {
  let cx = x;
  for (const ch of str) { const g = GLYPHS[ch] || GLYPHS[' ']; for (let gy = 0; gy < 7; gy++) for (let gx = 0; gx < 5; gx++) if (g[gy][gx] === '1') img.set(cx + gx, y + gy, c); cx += 6; }
}

// Rockbridge, California, 1978: damp asphalt, curbs and sidewalks, dry lawns, stucco and shingle roofs,
// palms and oaks, amber street lamps. Original layout; collision lives in the level JSON.
// smooth value noise (bilinear over hashed lattice) for puddles that read as pools, not speckle
const vnoise = (x, y, seed) => {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed), b = hash2(ix + 1, iy, seed), c = hash2(ix, iy + 1, seed), d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
};
export function paintRoute(level) {
  const [W, H] = level.size;
  const img = new Pix(W, H, '#1c2016');
  const R = roadQuery(level.road.points);
  const hw = level.road.width / 2, gut = level.road.gutter, walk = level.road.sidewalk;
  const LAWN = ['#161a12', '#20261a', '#2d3322', '#3d4129'];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const n = R.nearest(x + 0.5, y + 0.5);
    const d = n.d, lat = d * n.side;
    let c;
    const pv = vnoise(x / 9, y / 5, 9), puddle = pv > 0.8;
    if (d < hw) {
      c = hash2(x, y, 1) < 0.1 ? P.asphaltL : P.asphalt;
      if (Math.abs(Math.abs(lat) - 14) < 3 && bayer(x, y) < 0.22) c = '#2e3440';                // damp wheel paths
      if (hash2(x >> 2, y >> 2, 2) < 0.04 && bayer(x, y) < 0.5) c = '#20232b';                 // patched asphalt
      if (puddle) c = pv > 0.86 ? (bayer(x, y) < 0.12 ? '#5c95a1' : '#1b2533') : '#1b2533';   // rain puddles: dark mirror, rim, a glint
      if (Math.abs(lat) < 0.9 && (n.s % 26) < 13 && hash2(x, y, 3) > 0.12) c = P.line;         // centre dashes
      if (Math.abs(lat) > 0.9 && Math.abs(lat) < 1.9 && (n.s % 26) < 13 && hash2(x, y, 3) > 0.6) c = '#8a7a44';
    } else if (d < hw + gut) {
      c = d > hw + gut - 1.5 ? (bayer(x, y) < 0.5 ? P.concreteL : P.concrete) : bayer(x, y) < 0.3 ? '#2a3e4a' : '#2b2e34';   // wet gutter, curb lip
    } else if (d < hw + gut + walk) {
      const t = d - hw - gut;
      c = t < 9 ? (bayer(x, y) < 0.5 ? P.concrete : '#6b6a63') : LAWN[1 + (bayer(x, y) < 0.4 ? 1 : 0)];   // sidewalk, then parkway strip
      if (t < 9 && Math.floor(n.s) % 12 === 0) c = P.concreteD;                                      // expansion joints
      if (t >= 9 && hash2(x, y, 6) < 0.06) c = LAWN[3];
    } else {
      const g = hash2(x >> 2, y >> 2, 7);
      c = bayer(x, y) < 0.25 + g * 0.3 ? LAWN[2] : LAWN[1];
      if (hash2(x, y, 8) < 0.04) c = LAWN[3];
      if (g < 0.08) c = LAWN[0];
    }
    img.set(x, y, c);
  }

  // ---- solids ----
  for (const s of level.solids) {
    if (s.type === 'building') {
      const roofH = s.h - 10;
      const flat = s.label === 'service station' || s.label === 'rockbridge high gym' || s.label === "darnell's shed";
      for (let y = s.y; y < s.y + roofH; y++) for (let x = s.x; x < s.x + s.w; x++) {
        const edge = x === s.x || x === s.x + s.w - 1 || y === s.y;
        let c;
        if (flat) c = edge ? P.steel : hash2(x, y, 12) < 0.2 ? '#4a4a48' : bayer(x, y) < 0.3 ? '#35363a' : '#35363a';   // tar & gravel
        else {
          const row = (y - s.y) % 4;
          c = edge ? '#5a4a48' : row === 0 ? '#2a2226' : (x + Math.floor((y - s.y) / 4) * 3) % 7 === 0 ? '#2a2226' : '#4a3a40';  // shingles
          if (Math.abs(x - (s.x + s.w / 2)) < 0.6) c = '#6a565a';
        }
        if (y > s.y + roofH - 3) c = P.slate;
        img.set(x, y, c);
      }
      for (let y = s.y + roofH; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) {
        let c = y === s.y + roofH ? P.ink : flat ? (x % 4 === 0 ? P.slate : P.steel) : bayer(x, y) < 0.5 ? '#8a7360' : '#7a6452';  // stucco
        if (s.label === "darnell's shed") c = y === s.y + roofH ? P.ink : x % 3 === 0 ? P.slate : P.steel;              // corrugated
        img.set(x, y, c);
      }
      if (!flat) { img.rect(s.x + s.w - 14, s.y + 4, 5, 6, P.brickD); img.rect(s.x + s.w - 14, s.y + 4, 5, 1, P.brick); }
      for (let x = s.x; x < s.x + s.w; x++) img.set(x, s.y + s.h, P.ink);
    } else if (s.type === 'fence') {
      for (let y = s.y; y < s.y + s.h; y++) { img.set(s.x + 2, y, y % 3 ? P.steel : P.steelL); img.set(s.x + 3, y, (y >> 1) % 2 ? P.steelL : P.slate); if (y % 16 === 0) img.rect(s.x + 1, y, 4, 2, P.slate); }
    } else if (s.type === 'rail') {
      for (let y = s.y; y < s.y + s.h; y++) { img.set(s.x + 2, y, P.chromeL); img.set(s.x + 3, y, P.chrome); img.set(s.x + 4, y, P.slate); if (y % 12 === 0) img.rect(s.x + 1, y, 5, 2, P.woodD); }
    }
  }
  for (const w of level.windows) img.rect(w.x, w.y, w.w, w.h, bayer(w.x, w.y) < 0.5 ? P.amberL : P.amber);
  // service-station pumps + island
  img.rect(232, 816, 28, 14, P.concrete); img.rect(236, 820, 6, 8, P.red); img.rect(250, 820, 6, 8, P.red); img.set(237, 821, P.amberL); img.set(251, 821, P.amberL);
  // Darnell's yard: rows of junked cars in assorted faded paint
  const junk = [['#6a3a2c', '#8a5a44'], ['#4a5a6a', '#6a7a8a'], ['#5a5a3a', '#7a7a50'], ['#6e3a34', '#9a5b4c'], ['#3e4a3a', '#5a6a54'], ['#7a6a50', '#a08a68']];
  for (let k = 0; k < 6; k++) {
    const x = 196 + (k % 2) * 32, y = 1012 - Math.floor(k / 2) * 26, [c0, c1] = junk[k];
    img.rect(x, y - 20, 24, 10, c0); img.rect(x + 6, y - 19, 11, 8, c1); img.rect(x + 7, y - 19, 2, 8, P.glass); img.rect(x, y - 10, 24, 2, P.ink);
    if (hash2(k, 0, 3) < 0.5) img.rect(x + 18, y - 18, 3, 3, P.rust);
  }

  // ---- trees: California palms and live oaks, shadows thrown away from the lamps ----
  for (const [tx, ty, kind] of level.trees) {
    for (let y = ty - 2; y < ty + 16; y++) for (let x = tx - 2; x < tx + 18; x++)
      if (Math.hypot((x - tx - 5) / 11, (y - ty - 6) / 7) < 1 && bayer(x, y) < 0.55) img.set(x, y, '#0e110b');
    if (kind === 'palm') {
      for (let f = 0; f < 9; f++) {
        const a = f * (Math.PI * 2 / 9) + 0.2, len = 9 + (f % 3);
        for (let r = 1; r < len; r++) {
          const x = Math.round(tx + Math.cos(a) * r), y = Math.round(ty + Math.sin(a) * r + (r * r) / 40);
          img.set(x, y, r > len - 3 ? '#2d4a26' : a > 0.6 && a < 2.6 ? '#1c2a16' : '#3e6a32');
          if (r > 3 && r % 2) { img.set(x + Math.round(-Math.sin(a)), y + Math.round(Math.cos(a)), '#2d4a26'); }
        }
      }
      img.rect(tx - 1, ty - 1, 3, 3, '#6b5a3a'); img.set(tx, ty, '#8a7a50');
    } else {
      for (const [r, cA, cB] of [[9, '#1c2a16', P.ink], [6.5, '#2c3f20', '#1c2a16'], [3.5, '#3d5228', '#2c3f20']]) {
        for (let y = Math.floor(ty - r - 1); y <= ty + r + 1; y++) for (let x = Math.floor(tx - r - 1); x <= tx + r + 1; x++) {
          const a = Math.atan2(y - ty, x - tx), lobe = r * (0.82 + 0.18 * Math.cos(a * 5 + tx));
          const dd = Math.hypot(x - tx, y - ty);
          if (dd > lobe || hash2(x, y, 8) < 0.08) continue;
          img.set(x, y, a > 0.6 && a < 2.6 ? cB : cA);
        }
      }
    }
  }
  // ---- lamp posts ----
  for (const l of level.lamps) {
    img.rect(l.x - 1, l.y - 1, 3, 3, P.ink); img.line(l.x, l.y, l.x - 8, l.y - 2, P.slate);
    img.rect(l.x - 11, l.y - 4, 4, 3, P.steel); img.set(l.x - 10, l.y - 3, P.lamp); img.set(l.x - 9, l.y - 3, P.lamp);
  }
  // ---- signs ----
  for (const s of level.signs) {
    const w = s.text.length * 6 + 4;
    img.rect(s.x, s.y, w, 11, P.ink); img.rect(s.x + 1, s.y + 1, w - 2, 9, s.text === "DARNELL'S" ? P.ivory : '#1f4a3e');
    text(img, s.text, s.x + 3, s.y + 2, s.text === "DARNELL'S" ? '#2f6a3e' : P.ivory);
    img.rect(s.x + 4, s.y + 11, 2, 4, P.woodD); img.rect(s.x + w - 6, s.y + 11, 2, 4, P.woodD);
  }
  return img;
}
