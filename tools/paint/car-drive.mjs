// Overhead 3/4 road sprites. Christine (1958 Plymouth Fury) is authored once as a voxel shape with panel parameters and
// rendered by inverse-mapped stacking to N fixed headings (no runtime rotation, shared pivot 32,32).
import { Pix, hash2 } from '../lib/pix.mjs';
import { P } from '../lib/palette.mjs';

export const HEADINGS16 = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
export const headingAngle = i => -Math.PI / 2 + (i * Math.PI * 2) / 16; // screen angle, 0 = east, y down

// ---------- generic renderer ----------
// model(u, v, z) -> material string or null. u along length (rear=0), v across width (left=0 when facing east).
export function renderVoxels(model, { L, W, Z, angle, size = 64, ss = 3, shade, outline = P.ink, emissiveOnly = null, hz = 1.5 }) {
  const img = new Pix(size, size);
  const cx = size / 2, cy = size / 2;
  const ca = Math.cos(angle), sa = Math.sin(angle);
  const toModel = (sx, sy) => [sx * ca + sy * sa + L / 2, -sx * sa + sy * ca + W / 2];
  const voxel = (u, v, z) => (u < 0 || v < 0 || u >= L || v >= W || z < 0 || z >= Z ? null : model(Math.floor(u), Math.floor(v), z));
  const hits = new Array(size * size).fill(null);
  for (let zz = 0; zz < Math.ceil(Z * hz); zz++) {
    const z = Math.floor(zz / hz);
    for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
      // supersample coverage + majority material for clean rotated silhouettes
      const tally = new Map(); let n = 0;
      for (let j = 0; j < ss; j++) for (let i = 0; i < ss; i++) {
        const sx = px + (i + 0.5) / ss - cx, sy = py + (j + 0.5) / ss - cy + zz;
        const [u, v] = toModel(sx, sy);
        const m = voxel(u, v, z);
        if (m) { n++; tally.set(m, (tally.get(m) || 0) + 1); }
      }
      if (n * 2 < ss * ss) continue;
      const [u, v] = toModel(px + 0.5 - cx, py + 0.5 - cy + zz);
      let best = null, bc = -1; for (const [m, c] of tally) if (c > bc) { best = m; bc = c; }
      const ui = Math.max(0, Math.min(L - 1, Math.floor(u))), vi = Math.max(0, Math.min(W - 1, Math.floor(v)));
      hits[py * size + px] = { m: best, u: ui, v: vi, z, zz, fu: u, fv: v };
    }
  }
  for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
    const h = hits[py * size + px]; if (!h) continue;
    const top = !voxel(h.u, h.v, h.z + 1) && Math.floor((h.zz + 1) / hz) > h.z;
    // model-space outward normal from empty neighbours, rotated to screen
    let nu = 0, nv = 0;
    if (!voxel(h.u + 1, h.v, h.z)) nu += 1; if (!voxel(h.u - 1, h.v, h.z)) nu -= 1;
    if (!voxel(h.u, h.v + 1, h.z)) nv += 1; if (!voxel(h.u, h.v - 1, h.z)) nv -= 1;
    const nx = nu * ca - nv * sa, ny = nu * sa + nv * ca;
    const light = -0.55 * nx - 0.35 * ny; // key light from upper-left
    if (emissiveOnly) { const c = emissiveOnly(h.m, h); if (c) img.set(px, py, c); continue; }
    const c = shade(h.m, { top, light, z: h.z, u: h.u, v: h.v, px, py, nx, ny, edge: nu !== 0 || nv !== 0 });
    if (c) img.set(px, py, c);
  }
  if (outline && !emissiveOnly) img.outline(outline);
  return img;
}

// ---------- Christine: '58 Fury hardtop. Long hood, low white roof, fins, quad lamps, silver side band ----------
export const CAR = { L: 48, W: 20, Z: 10 };

export function christineModel(s) {
  const L = CAR.L, W = CAR.W;
  const F = L - 1 - Math.round(5 * s.fender);
  const finDrop = Math.round(2 * s.fin);
  const dentAt = (u, v) => s.side > 0.05 && hash2(u >> 2, v, 41) < s.side * 0.35;
  return (u, v, z) => {
    const c = v - (W - 1) / 2, a = Math.abs(c);
    // wheels peek out below the body sides
    if (z <= 2 && a > 7 && a <= 9.5 && ((u >= 8 && u <= 14) || (u >= 34 && u <= Math.min(40, F - 6)))) {
      if (z <= 1 || a > 9) return a > 9 && z === 1 ? 'wall' : 'tire';
    }
    if (u > F) return null;
    // bumpers (front one bends diagonally with damage)
    const bentF = F - Math.round(s.bumper * 3 * ((c + 9.5) / 19));
    if (z >= 2 && z <= 3 && u >= bentF && u <= F && a <= 9.5) {
      if (s.bumper > 0.75 && hash2(u, v, 2) < 0.2) return null;
      return 'chrome';
    }
    if (z >= 2 && z <= 3 && u === 0 && a <= 9) return 'chrome';
    if (u > bentF) return null;
    const bodyF = bentF - 1;
    // round the corners, taper nose and tail
    if (a > 8.5 && (u > bodyF - 1 || u < 1)) return null;
    if (a > 7.5 && u > bodyF - 2 && z >= 4) return null;
    if (a > 9.5) return null;
    // lower body 2..4, beltline/top surface 5
    if (z >= 2 && z <= 5 && u >= 1 && u <= bodyF) {
      if (z <= 4 && a > 8.5 && dentAt(u, v) && z === 3) return null;
      if (u >= bodyF - 1 && z >= 3 && z <= 4) {
        // quad headlamps: two round lamps per side under the hood brow, chrome between
        if (a >= 4.8 && a <= 8.8 && z === 4) return a >= 7.3 ? 'lamp' : a <= 6.3 ? 'lampS' : 'chrome';
        if (a <= 4.5) return z === 4 ? 'grille' : 'chrome';          // wide horizontal grille
      }
      if (z === 5 && u >= bodyF - 1 && a >= 4.8 && a <= 8.8) return 'chrome'; // lamp hood brows
      if (z === 5 && u >= 32 && a <= 0.6) return 'crease';
      // silver side band: narrow along the doors and front fender, opening into the fin wedge behind the door
      if (a > 8.5 && z === 4 && u >= 14 && u <= bodyF - 4) return 'insert';
      if (a > 8.5 && u >= 1 && u <= 15 && z >= 3 && z <= 5 && z >= 5 - Math.floor((16 - u) / 6)) return 'insert';
      if (z === 5 && s.hood > 0.1 && u >= 30 && hash2(u >> 1, v >> 1, 51) < s.hood * 0.45) return 'dent';
      return 'body';
    }
    // hood buckle ridges rise above the hood surface
    if (z === 6 && s.hood > 0.3 && u >= 31 && u <= bodyF - 1 && (u % 5 === 0) && a < 7) return 'body';
    // fins
    if (z >= 6 && z <= 7 && a >= 7.5 && u >= 0 && u <= 15) {
      const drop = c < 0 ? finDrop : 0;
      const h = 5 + Math.min(2.4, (16 - u) / 5) - drop;
      if (z <= h) return u <= 1 ? 'tail' : a > 8.5 && z === 6 && u <= 12 ? 'insert' : 'body';
      return null;
    }
    if (z === 6 && u === 46 && a < 0.6 && bodyF >= 45) return 'chrome'; // hood ornament
    // cabin
    if (z >= 6 && z <= 8) {
      const roof = z === 8;
      const u0 = z === 6 ? 15 : z === 7 ? 16 : 18, u1 = z === 6 ? 31 : z === 7 ? 30 : 28;
      const aw = z === 6 ? 8 : z === 7 ? 7.5 : 6.5;
      if (u < u0 || u > u1 || a > aw) return null;
      if (roof) {
        if (s.roof > 0.5 && u >= 21 && u <= 26 && a <= 4) return 'roofDent';
        return 'roof';
      }
      if (u <= 18) return u <= 17 && a > 5 ? 'roof' : 'glass';  // white C-pillars + wraparound rear glass
      if (u >= 27 || a > 6.5) return 'glass';
      return 'interior';
    }
    return null;
  };
}

export function christineShade(s) {
  return (m, k) => {
    const { top, light, z, u, v, px, py } = k;
    const lit = light > 0.25, dark = light < -0.25;
    switch (m) {
      case 'body': {
        if (top) return k.edge && lit ? P.furyH : (k.edge || z >= 6 || (u + v * 3) % 23 === 0) ? P.furyL : P.fury;
        if (z <= 2) return P.furyK;
        return lit ? P.fury : dark ? P.furyK : P.furyD;
      }
      case 'dent': return top ? (hash2(u, v, 3) > 0.5 ? P.furyD : P.furyK) : P.furyD;
      case 'crease': return top ? P.furyH : P.fury;
      case 'insert': return top ? P.insertL : lit ? P.insertL : dark ? P.insertD : P.insert;
      case 'chrome': return top ? P.chromeL : lit ? P.chromeL : dark ? P.chromeD : P.chrome;
      case 'grille': return P.chromeD;
      case 'roof': return top ? (lit ? P.white : P.ivory) : dark ? P.ivoryD : P.ivoryS;
      case 'roofDent': return (u + v) % 3 ? P.ivoryD : P.ivoryS;
      case 'glass': {
        if (s.glass > 0.15 && hash2(u, v + z * 31, 61) < s.glass * 0.55) return hash2(u, v, 62) > 0.5 ? P.glassH : P.white;
        if (s.glass > 0.7 && hash2(u, v, 63) < 0.25) return P.ink;
        return top ? ((u + v) % 5 === 0 ? P.glassH : P.glassL) : lit ? P.glassL : P.glass;
      }
      case 'interior': return P.glassK;
      case 'lamp': return s.lights > 0.55 ? P.lampD : P.lamp;
      case 'lampS': return s.lights > 0.55 ? P.lampD : P.lampM;
      case 'tail': return s.fin > 0.75 ? P.tailD : P.tail;
      case 'tire': return P.tire;
      case 'wall': return P.wall;
      default: return null;
    }
  };
}

const PANEL_OF = { body: 'side', dent: 'hood', crease: 'hood', insert: 'side', chrome: 'chrome', grille: 'bumper', roof: 'roof', roofDent: 'roof', glass: 'glass', interior: 'glass', lamp: 'lights', lampS: 'lights', tail: 'lights', tire: 'tire', wall: 'tire' };

export function renderChristine(s, headingIndex) {
  const angle = headingAngle(headingIndex);
  const model = christineModel(s);
  const base = christineShade(s);
  const strain = s.strain || {};
  const shade = (m, k) => {
    let c = base(m, k);
    let panel = PANEL_OF[m];
    if (m === 'body') panel = k.u >= 30 ? (k.z >= 5 ? 'hood' : 'fender') : k.u <= 15 && k.z >= 5 ? 'fin' : 'side';
    if (m === 'chrome' && k.u >= 40) panel = 'bumper';
    const f = strain[panel] || 0;
    if (f > 0 && c) { // regeneration: sheen lines sweep the panel being forced back into shape, seams glint
      const vv = (((k.px * 2 - k.py * 3 + (s.phase || 0) * 4) % 10) + 10) % 10;
      const red = m === 'body' || m === 'crease' || m === 'dent';
      if (vv === 0 && f > 0.3 && (red || m === 'chrome' || m === 'roof')) c = red ? (f > 0.6 ? P.strainH : P.strain) : P.white;
      else if (hash2(k.px, k.py, 71 + (s.phase || 0)) < f * 0.02) c = red ? P.strainH : P.white;
    }
    // light scratching on top surfaces
    if (s.scratch > 0.2 && m === 'body' && k.top && hash2(k.u, k.v, 81) < s.scratch * 0.08) c = P.steelL;
    return c;
  };
  return renderVoxels(model, { ...CAR, angle, shade });
}

export function renderChristineLights(s, headingIndex) {
  const angle = headingAngle(headingIndex);
  return renderVoxels(christineModel(s), {
    ...CAR, angle,
    emissiveOnly: m => (m === 'lamp' || m === 'lampS') ? (s.lights > 0.55 ? null : P.lamp) : m === 'tail' ? '#ff5a40' : null,
  });
}

// ---------- fictional obstacle: dairy box van (no real make or livery) ----------
export const VAN = { L: 40, W: 18, Z: 13 };
export function renderVan(headingIndex) {
  const angle = headingAngle(headingIndex);
  const model = (u, v, z) => {
    const a = Math.abs(v - 8.5);
    if (z <= 1 && a > 6.5 && a <= 8.5 && ((u >= 5 && u <= 10) || (u >= 30 && u <= 35))) return 'tire';
    if (a > 8.5) return null;
    if (z >= 2 && z <= 11 && u >= 0 && u <= 27) return z === 11 ? 'boxTop' : (z >= 6 && z <= 7 ? 'stripe' : 'box');
    if (u >= 28 && u <= 39 && z >= 2 && z <= 8) {
      if (u >= 37 && z <= 3) return 'chrome';
      if (z >= 6 && u >= 30 && u <= 34) return z === 8 ? 'cab' : 'glass';
      if (z >= 6 && u > 34) return null;
      if (u >= 38 && z === 4 && a >= 5) return 'lamp';
      return 'cab';
    }
    return null;
  };
  const shade = (m, { top, light }) => {
    const lit = light > 0.25, dark = light < -0.25;
    switch (m) {
      case 'box': return top ? P.snow : lit ? P.snow : dark ? P.steelL : P.pale;
      case 'boxTop': return P.white;
      case 'stripe': return top ? P.redL : dark ? P.redD : P.red;
      case 'cab': return top ? P.oliveL : dark ? '#2e3518' : P.olive;
      case 'glass': return top ? P.glassL : P.glass;
      case 'chrome': return top ? P.chromeL : P.chrome;
      case 'lamp': return P.lampM;
      case 'tire': return P.tire;
    }
    return null;
  };
  return renderVoxels(model, { ...VAN, angle, shade });
}
