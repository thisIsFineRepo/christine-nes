// Asset validator: decodes every PNG in the manifest and checks frame contracts, alpha, empty frames,
// shared-pivot drift across headings, rebuild endpoint identity, level/data JSON, and palette budget.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Pix } from './lib/pix.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const A = p => path.join(ROOT, 'assets', p);
const man = JSON.parse(fs.readFileSync(A('manifest.json'), 'utf8'));
const res = []; const ok = (m) => res.push(['ok', m]); const warn = m => res.push(['warn', m]); const err = m => res.push(['ERROR', m]);
const ids = new Set();
const imgs = {};
const frameOf = (a, img, i) => img.sub((i % a.columns) * a.frame_width, Math.floor(i / a.columns) * a.frame_height, a.frame_width, a.frame_height);
const opaque = p => { let n = 0; for (const c of p.px) if (c & 0xff) n++; return n; };

for (const a of man.assets) {
  if (ids.has(a.id)) err(`${a.id}: duplicate id`); ids.add(a.id);
  const f = A(a.path);
  if (!fs.existsSync(f)) { err(`${a.id}: missing ${a.path}`); continue; }
  let img; try { img = Pix.fromPNG(f); } catch (e) { err(`${a.id}: PNG decode failed (${e.message})`); continue; }
  imgs[a.id] = img;
  if (a.columns) {
    const ew = a.frame_width * a.columns, eh = a.frame_height * (a.rows || 1);
    if (img.w !== ew || img.h !== eh) err(`${a.id}: ${img.w}x${img.h} != contract ${ew}x${eh}`);
    else ok(`${a.id}: ${img.w}x${img.h} = ${a.columns}x${a.rows || 1} @ ${a.frame_width}x${a.frame_height}`);
    if (a.origin && (a.origin.x < 0 || a.origin.x >= a.frame_width || a.origin.y < 0 || a.origin.y >= a.frame_height)) err(`${a.id}: origin outside frame`);
    const allowedEmpty = [...(a.spare_frames || []), ...(a.optional_rows || []).flatMap(r => [...Array(a.columns).keys()].map(c => r * a.columns + c))];
    const empty = [];
    for (let i = 0; i < a.columns * (a.rows || 1); i++) if (!allowedEmpty.includes(i) && !opaque(frameOf(a, img, i))) empty.push(i);
    if (empty.length) err(`${a.id}: empty frames ${empty.join(',')}`);
    for (const [n, an] of Object.entries(a.animations || {})) {
      const bad = an.frames.filter(i => i >= a.columns * (a.rows || 1));
      if (bad.length) err(`${a.id}.${n}: frame index out of range ${bad}`);
      if (Array.isArray(an.frame_ms) && an.frame_ms.length !== an.frames.length) err(`${a.id}.${n}: frame_ms length mismatch`);
    }
  } else if (a.frame_width && (img.w !== a.frame_width || img.h !== a.frame_height)) err(`${a.id}: ${img.w}x${img.h} != ${a.frame_width}x${a.frame_height}`);
  else ok(`${a.id}: ${img.w}x${img.h}`);
  // transparency: sprites must have a clear background, full-screen plates must be opaque
  let clear = 0; for (const c of img.px) if (!(c & 0xff)) clear++;
  const plate = ['garage_background', 'title_backdrop', 'road_night', 'ui_dash', 'arnie_early_portrait', 'arnie_transformed_portrait', 'darnell_portrait', 'dennis_portrait', 'leigh_portrait', 'arnie_mid_portrait', 'darnells_exterior', 'premonition_station', 'premonition_road', 'lebay_portrait', 'buddy_portrait', 'factory_day', 'factory_night', 'rockbridge_high', 'lebay_yard', 'rockbridge_field', 'drivein_lot', 'cabin', 'alley', 'station', 'station_pov_office', 'station_pov_bay', 'junkins_portrait', 'den', 'arena', 'yard', 'cube_close', 'ui_frame'].includes(a.id);
  if (plate && clear) warn(`${a.id}: ${clear} transparent px in an opaque plate`);
  if (!plate && !clear) err(`${a.id}: sprite has no transparent pixels`);
  // palette budget (per sheet) – keeps the art in tight clusters
  const n = img.colors().size, budget = a.palette_budget || (plate ? 64 : 48);
  if (n > budget) warn(`${a.id}: ${n} colours (budget ${budget})`);
}

// pivot drift across headings for every condition row of the drive sheet
for (const id of ['christine_drive', 'dairy_van']) {
  const a = man.assets.find(x => x.id === id), img = imgs[id]; if (!img) continue;
  let worst = 0, where = '';
  for (let r = 0; r < (a.rows || 1); r++) {
    const cs = [];
    for (let h = 0; h < a.columns; h++) {
      const f = frameOf(a, img, r * a.columns + h); let sx = 0, sy = 0, n = 0;
      for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (f.alpha(x, y)) { sx += x; sy += y; n++; }
      cs.push([sx / n, sy / n]);
    }
    const mx = cs.reduce((s, c) => s + c[0], 0) / cs.length, my = cs.reduce((s, c) => s + c[1], 0) / cs.length;
    for (const [i, c] of cs.entries()) { const d = Math.hypot(c[0] - mx, c[1] - my); if (d > worst) { worst = d; where = `row ${r} heading ${i}`; } }
    if (Math.abs(mx - a.origin.x) > 1.5) err(`${id}: row ${r} mean centroid x ${mx.toFixed(1)} off pivot ${a.origin.x}`);
  }
  (worst < 4 ? ok : warn)(`${id}: heading centroid drift max ${worst.toFixed(2)}px (${where})`);
}
// headlamps must face the heading: lit lamp centroid lies forward of the pivot
{
  const a = man.assets.find(x => x.id === 'christine_lights'), img = imgs[a.id];
  let bad = [];
  for (let h = 0; h < 16; h++) {
    const f = frameOf(a, img, h), ang = -Math.PI / 2 + h * Math.PI / 8; let fx = 0, fy = 0, n = 0;
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const c = f.get(x, y); if ((c & 0xff) && (c >>> 24) > 0xf0 && ((c >>> 16) & 0xff) > 0xe0) { fx += x - 32; fy += y - 28; n++; } }
    const facesCamera = Math.sin(ang) > -0.5; // front face visible unless the car points away up-screen
    if (!n ? facesCamera : (fx * Math.cos(ang) + fy * Math.sin(ang)) / n < 6) bad.push(h);
  }
  bad.length ? err(`headlamps not forward on headings ${bad}`) : ok('headlamp layer: lamps sit forward of the pivot on every pose where the nose faces the camera');
}
// rebuild endpoints must equal garage mangled/pristine exactly
{
  const r = man.assets.find(x => x.id === 'christine_regeneration'), g = man.assets.find(x => x.id === 'christine_garage');
  const same = (p, q) => p.px.every((v, i) => v === q.px[i]);
  const R = imgs[r.id], G = imgs[g.id];
  if (R && G) {
    (same(frameOf(r, R, 0), frameOf(g, G, g.state_frames.mangled)) ? ok : err)('rebuild frame 0 == garage mangled (pixel-exact)');
    (same(frameOf(r, R, 7), frameOf(g, G, g.state_frames.pristine)) ? ok : err)('rebuild frame 7 == garage pristine (pixel-exact)');
    // wheels planted on the same ground line in every condition/rebuild frame
    const groundRows = [];
    for (const [sheet, img, n] of [[g, G, 6], [r, R, 8]]) for (let i = 0; i < n; i++) {
      const f = frameOf(sheet, img, i); let lowest = 0; for (let y = 0; y < 64; y++) for (let x = 0; x < 128; x++) if (f.alpha(x, y)) lowest = Math.max(lowest, y);
      groundRows.push(lowest);
    }
    const spread = Math.max(...groundRows) - Math.min(...groundRows);
    (spread <= 1 ? ok : warn)(`garage/rebuild ground line consistent (bottom rows ${[...new Set(groundRows)].join(',')}; origin y ${g.origin.y})`);
  }
}
// data files
for (const [k, p] of Object.entries(man.data)) {
  try { const j = JSON.parse(fs.readFileSync(A(p), 'utf8')); ok(`data.${k}: ${p} parses`);
    if (k === 'level') {
      if (!j.road?.points?.length) err('level: no road');
      if (!j.checkpoints.some(c => c.goal)) err('level: no goal checkpoint');
      const [W, H] = j.size; const lv = man.assets.find(a => a.level === p); const im = lv && imgs[lv.id];
      if (im && (im.w !== W || im.h !== H)) err(`level image ${im.w}x${im.h} != level.size ${W}x${H}`);
      for (const s of j.solids) if (s.x < 0 || s.y < 0 || s.x + s.w > W || s.y + s.h > H) warn(`level solid ${s.label || s.type} outside map`);
    }
    if (k === 'dialogue') for (const [key, lines] of Object.entries(j.lines)) for (const [who] of lines) if (!j.speakers[who]) err(`dialogue ${key}: unknown speaker ${who}`);
  } catch (e) { err(`data.${k}: ${e.message}`); }
}
// font: every char in the chars string has a non-empty cell (space excepted)
{
  const a = man.assets.find(x => x.id === 'font'), img = imgs.font; const blanks = [];
  [...a.chars].forEach((ch, i) => { if (ch !== ' ' && !opaque(frameOf(a, img, i))) blanks.push(ch); });
  blanks.length ? err(`font: blank glyph cells for ${blanks.join('')}`) : ok(`font: ${a.chars.length} glyphs mapped`);
}

const counts = { ok: 0, warn: 0, ERROR: 0 };
for (const [lvl, m] of res) { counts[lvl]++; console.log(`${lvl === 'ok' ? '  ok ' : lvl === 'warn' ? ' warn' : 'ERROR'}  ${m}`); }
console.log(`\n${counts.ok} ok, ${counts.warn} warnings, ${counts.ERROR} errors`);
process.exit(counts.ERROR ? 1 : 0);
