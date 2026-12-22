// CHRISTINE cast, 24x40 side-view sprite sheets (8 cols x 4 rows), facing right, origin x=12 y=36.
// Arnie Cunningham early (glasses, combed-down hair, pale zip jacket) and transformed (swept-back hair,
// no glasses, black leather) share one head shape; Will Darnell is broad, balding, gray suit, cigar.
import { Pix } from '../lib/pix.mjs';
import { P } from '../lib/palette.mjs';

// k ink, s/S/L skin, n nose, m mouth, r ear, e eye, h/H/j hair, G glasses frame, l lens, t tape, w gray fringe
const HEADS = {
  arnieEarly: [
    '...kkkkk...',
    '..khhhhhkk.',
    '.khhjhhhhhk',
    'khhhhhhhhhk',
    'khHhhhhhhk.',
    'khHhrGGGGGk',
    'khHhrsGleGn',
    'khhhSsGGGGs',
    '.khhSsssssk',
    '..kHSSssmkk',
    '....kSSk...',
  ],
  arnieLate: [
    '..kkkkkkk..',
    '.khhhjjhhkk',
    'khhjjjhhhhk',
    'khhhhhhhhhk',
    'khHhhhhLssk',
    'khHhrsLssLk',
    'khHhrssseLk',
    'khhhSsssssn',
    '.khhSssssmk',
    '..kHSSssskk',
    '....kSSk...',
  ],
  dennis: [
    '..kkkkkk...',
    '.khjhjhhkk.',
    'khjhhjhjhhk',
    'khhhhhhhhhk',
    'khHhhhLsssk',
    'khHhrssssLk',
    'khHhrsssesk',
    '.khhSssssLn',
    '.kSSsssssmk',
    '..kSSSssskk',
    '....kSSk...',
  ],
  lebay: [
    '...kkkkk...',
    '..kwwjwwkk.',
    '.kwjwwwjwwk',
    'kwwwwLsssLk',
    'kwwwsssSssk',
    'kwwwrssssek',
    'kwwwrsssssn',
    'kwwwbbbbbbk',
    '.kwbbbmbbbk',
    '..kbbbbbbk.',
    '...kbbbk...',
  ],
  worker: [
    '...kkkkk...',
    '..kccccccc.',
    '.kcccccccck',
    'kcccccccccc',
    'khhsssssLk.',
    'khhrssssLk.',
    'khhrsssesk.',
    '.khSssssn..',
    '.kSSsssmk..',
    '..kSSsssk..',
    '....kSSk...',
  ],
  leigh: [ // Leigh Cabot: long auburn hair with a soft fringe, falling past the shoulders
    '..kkkkkk...',
    '.khhjhhhkk.',
    'khhjhhjhhhk',
    'khhhhhhjhhk',
    'khhhhhhLsLk',
    'khHhhrssssk',
    'khHhhrsssek',
    'khHhhSsssLn',
    'khHhhSsssmk',
    'khHhhkSSskk',
    '.khHk.kSSk.',
  ],
  buddy: [ // Buddy Repperton: shaggy dirty-blond hair to the collar, heavy brow, a sneer
    '..kkkkkk...',
    '.khjhhjhkk.',
    'khhhjhhhhhk',
    'khhhhhhhjhk',
    'khhhhhLLsLk',
    'khHhrssssLk',
    'khHhrssseLk',
    'khHhSsssssn',
    'khhkSssmmkk',
    '.kk.kSSssk.',
    '....kSSk...',
  ],
  helmet: [ // 1978 football helmet: shell, centre stripe, grey cage over the face
    '..kkkkkkk..',
    '.kcjjcccckk',
    'kcccjjccccck',
    'kccccjjcccck',
    'kccccccFssk.',
    'kcccrcFsseF.',
    'kcccrcFsssF.',
    'kcccccFssmF.',
    '.kccccFFFFk.',
    '..kSSSsssk..',
    '....kSSk....',
  ],
  darnell: [
    '...kkkkk...',
    '..kLsssLk..',
    '.kLssssssk.',
    'kwwssssssLk',
    'kwwsssSsssk',
    'kwwsrsLsssk',
    'kwwsrssseLk',
    '.kwsSsssssn',
    '.kSSsssssmk',
    '..kSSSssssk',
    '...kSSSSk..',
  ],
};

export const CAST = {
  arnieEarly: {
    head: 'arnieEarly', hair: ['#241a16', '#0d0a0a', '#4a3a32'],
    coat: ['#8fa3b6', '#5d7186', '#bccad6'], coatLen: 23, collar: '#d8cdb0',
    pants: ['#2b2b38', '#17171f', '#44445a'], shoes: ['#4a3020', '#2a1a10'], slouch: 1, width: 9,
  },
  arnieLate: {
    head: 'arnieLate', hair: ['#241a16', '#0d0a0a', '#4a3a32'],
    coat: ['#1e1e26', '#0a0a0e', '#4c5066'], coatLen: 24, collarUp: true, tee: '#2a1e24',
    pants: ['#24242c', '#121216', '#3a3a46'], shoes: ['#141012', '#2e2426'], slouch: 0, width: 10, glint: '#e35042',
  },
  dennis: { // athletic, light-brown hair, red varsity jacket with pale sleeves over a gray hoodie, jeans
    head: 'dennis', hair: ['#8a6a3e', '#5a4428', '#b8945a'],
    coat: ['#b52832', '#6d1425', '#e35042'], sleeves: ['#d6d2c6', '#9a968c', '#efede4'], coatLen: 22, collar: '#8a8d94', letter: '#efede4',
    pants: ['#4a6a9a', '#2e4466', '#6a8ab8'], shoes: ['#e6e2d6', '#9a968c'], slouch: 0, width: 11,
  },
  lebay: { // George LeBay: stooped, gray hair and beard, sleeveless undershirt, back brace, old work trousers
    head: 'lebay', hair: ['#9a9a92', '#6a6a64', '#c8c8c0'], beard: '#b4b2a8',
    coat: ['#d8cdb0', '#a89c80', '#ece4cc'], sleeves: [P.skin, P.skinS, P.skinL], coatLen: 21, brace: ['#c8b48a', '#8a7650'],
    pants: ['#5a5a42', '#3a3a2a', '#7a7a5a'], shoes: ['#3a2a1e', '#22180f'], slouch: 2, width: 10,
  },
  worker: { // Detroit, 1957: tan work shirt, gray trousers, flat cap
    head: 'worker', hair: ['#3a2a20', '#22180f', '#5a4430'], cap: '#4a5462',
    coat: ['#c8b48a', '#8f7c58', '#e0d0a8'], coatLen: 22, collar: '#e0d0a8',
    pants: ['#5a6270', '#363c46', '#7a8290'], shoes: ['#2a1a10', '#1a100a'], slouch: 0, width: 11,
  },
  leigh: { // pale pink sweater, knee-length camel skirt, stockinged legs, brown loafers
    head: 'leigh', hair: ['#6e3a22', '#3e1e14', '#a0603a'], longHair: true,
    coat: ['#e8bfb4', '#b48c84', '#f6d8ce'], coatLen: 19, collar: '#f6d8ce',
    skirt: ['#a07a52', '#6e5236', '#c49a6a'],
    pants: ['#d8a88a', '#a87a62', '#ecc4a8'], shoes: ['#5a3020', '#3a1e14'], slouch: 0, width: 9,
  },
  buddy: { // faded denim jacket over a dark tee, dark jeans, scuffed boots
    head: 'buddy', hair: ['#b89a5a', '#7a6238', '#d8c08a'], longHair: true,
    coat: ['#4a6a9a', '#2e4466', '#6a8ab8'], coatLen: 22, tee: '#24242c', collar: '#6a8ab8',
    pants: ['#2e3a52', '#1a2236', '#44506a'], shoes: ['#3a2416', '#22140c'], slouch: 1, width: 10,
  },
  moochie: { // Moochie: heavy-set, dark curly hair, red plaid flannel over a white tee
    head: 'dennis', hair: ['#1a120c', '#0c0806', '#3a2a1c'],
    coat: ['#a8343a', '#6d1c22', '#c85a52'], coatLen: 20, tee: '#d8d4c8', collar: '#c85a52',
    pants: ['#2e3a52', '#1a2236', '#44506a'], shoes: ['#1a1410', '#2a2018'], slouch: 1, width: 13,
  },
  richie: { // Rich Cholony: lank dark hair, black tee under a leather vest
    head: 'buddy', hair: ['#2a1e16', '#140e0a', '#4a3a2a'], longHair: true,
    coat: ['#2a2420', '#14100e', '#4a403a'], coatLen: 16, tee: '#14141a', collar: '#4a403a',
    pants: ['#3a3e48', '#24262e', '#5a5e68'], shoes: ['#1a1410', '#2a2018'], slouch: 1, width: 9,
  },
  vandenberg: { // Don Vandenberg: wiry, olive army surplus jacket, knit cap
    head: 'worker', hair: ['#3a2a20', '#22180f', '#5a4430'], cap: '#3a4a3a',
    coat: ['#5a6a3e', '#3a4626', '#7a8a56'], coatLen: 24, tee: '#8a8270', collar: '#7a8a56',
    pants: ['#4a4438', '#2e2a22', '#6a6250'], shoes: ['#1a1410', '#2a2018'], slouch: 0, width: 9,
  },
  junkins: { // Det. Rudolph Junkins: lean and stooped, thin sandy-gray hair, a rumpled tan suit, dark tie
    head: 'dennis', hair: ['#8a7a5a', '#5a4e3a', '#b4a47e'],
    coat: ['#a8946a', '#7a6a48', '#c8b48a'], coatLen: 24, tee: '#d8d4c8', collar: '#3a2a2a',
    pants: ['#8a7a58', '#5a4e38', '#a8966e'], shoes: ['#2a1e14', '#3a2a1e'], slouch: 2, width: 10,
  },
  patron: { // a moviegoer from the next row: rain hat, tan raincoat
    head: 'worker', hair: ['#3a2a20', '#22180f', '#5a4430'], cap: '#3a3a42',
    coat: ['#b4a07a', '#7a6a4e', '#d0bc94'], coatLen: 27, collar: '#d0bc94',
    pants: ['#3a3e48', '#24262e', '#5a5e68'], shoes: ['#1a1410', '#2a2018'], slouch: 0, width: 12,
  },
  dennisFootball: { // Rockbridge red and white: helmet, shoulder pads, the ball tucked in
    head: 'helmet', hair: ['#efede4', '#c8c6bc', '#ffffff'], cap: '#b52832', mask: '#c8c6bc',
    coat: ['#b52832', '#6d1425', '#e35042'], coatLen: 21, pads: true, number: '#efede4', carry: true,
    pants: ['#e6e2d6', '#9a968c', '#ffffff'], shoes: ['#14121a', '#2a2830'], slouch: 0, width: 12,
  },
  opponent: { // the visitors: navy and gold
    head: 'helmet', hair: ['#c8a040', '#8a6a24', '#f0d070'], cap: '#1f2d58', mask: '#8a8d94',
    coat: ['#1f2d58', '#0f1630', '#3a4c88'], coatLen: 21, pads: true, number: '#f0d070',
    pants: ['#c8a040', '#8a6a24', '#f0d070'], shoes: ['#14121a', '#2a2830'], slouch: 0, width: 12,
  },
  darnell: {
    head: 'darnell', hair: ['#8f9196', '#5a5c60', '#c4c6c8'],
    coat: ['#5b5f68', '#363940', '#80858e'], coatLen: 26, collar: '#e6e2d6', tie: '#3a1a1e',
    pants: ['#3c3e44', '#24262a', '#55585e'], shoes: ['#1a1410', '#2a2018'], slouch: 0, width: 13, cigar: true,
  },
};

function headColor(ch, spec, blink) {
  const [h, hd, hl] = spec.hair;
  const map = {
    k: P.ink, s: P.skin, S: P.skinS, L: P.skinL, n: P.skin, m: P.skinD, r: P.skinS,
    e: blink ? P.skinS : P.ink, h, H: hd, j: hl, w: h,
    G: '#0e0d12', l: blink ? P.skinS : P.glassH, t: '#efede4', b: spec.beard, c: spec.cap, F: spec.mask,
  };
  return map[ch];
}

// frame kinds: idle(i 0..3), walk(i 0..7), interact(i 0..3), pose(i 0..3)
export function paintHuman(spec, kind, i) {
  const img = new Pix(24, 40);
  const set = (x, y, c) => c && img.set(x, y, c);
  const walking = kind === 'walk';
  const ph = walking ? (i / 8) * Math.PI * 2 : 0;
  const bob = walking ? (Math.abs(Math.sin(ph)) < 0.5 ? 1 : 0) : kind === 'idle' && (i === 1 || i === 2) ? 0 : 0;
  const breathe = kind === 'idle' && (i === 1 || i === 2) ? 1 : 0;
  const top = 2 + bob + spec.slouch;
  const torsoX = 12 - Math.floor(spec.width / 2);
  const [c0, c1, c2] = spec.coat;
  const [p0, p1, p2] = spec.pants;

  // ---- legs (far leg first, darker) ----
  const hipY = top + 22 - spec.slouch;
  const leg = (dx, lift, far) => {
    const fx = 12 + dx, hx = 12 + Math.round(dx * 0.35);
    for (let y = hipY; y <= 34 - lift; y++) {
      const t = (y - hipY) / (34 - lift - hipY);
      const x = Math.round(hx + (fx - hx) * t);
      for (let k = -1; k <= 2; k++) set(x + k - (far ? 1 : 0), y, far ? (k === 2 ? P.ink : k === -1 ? P.ink : p1) : k === -1 ? P.ink : k === 0 ? p1 : k === 2 ? p2 : p0);
    }
    // shoe
    const sy = 35 - lift;
    for (let k = -1; k <= 3; k++) set(fx + k, sy, far ? spec.shoes[1] : k === 3 ? spec.shoes[1] : spec.shoes[0]);
    for (let k = -1; k <= 2; k++) set(fx + k, sy + 1, P.ink);
    if (!far) set(fx + 2, sy - 1, spec.shoes[0]);
  };
  const stride = walking ? Math.round(3.5 * Math.sin(ph)) : 0;
  const liftN = walking && Math.cos(ph) > 0.4 ? 1 : 0, liftF = walking && Math.cos(ph) < -0.4 ? 1 : 0;
  if (kind === 'pose' && spec.head === 'darnell') { leg(-3, 0, true); leg(3, 0, false); }
  else { leg(-stride, liftF, true); leg(stride, liftN, false); }

  if (spec.skirt) { // a skirt over the legs, flaring a pixel every few rows and swaying with the stride
    const [k0, k1, k2] = spec.skirt, y0 = top + 18, y1 = top + 27;
    for (let y = y0; y <= y1; y++) {
      const fl = Math.floor((y - y0) / 3), x0 = torsoX - fl + (walking ? Math.round(Math.sin(ph)) : 0), x1 = torsoX + spec.width - 1 + fl;
      for (let x = x0; x <= x1; x++) set(x, y, x === x0 || x === x1 || y === y1 ? P.ink : x === x0 + 1 ? k1 : x >= x1 - 2 ? k2 : (x - x0) % 4 === 2 && y > y0 + 2 ? k1 : k0);
    }
  }
  // ---- far arm ----
  const sh = [12 + 2, top + 12 + breathe];
  const armSwing = walking ? -Math.round(2.5 * Math.sin(ph)) : 0;
  const [a0, a1, a2] = spec.sleeves || spec.coat;
  const drawArm = (hx, hy, far, sleeve = a0) => {
    const [sx, sy] = [sh[0] - (far ? 3 : 0), sh[1]];
    const n = Math.max(Math.abs(hx - sx), Math.abs(hy - sy));
    for (let s = 0; s <= n; s++) {
      const x = Math.round(sx + ((hx - sx) * s) / n), y = Math.round(sy + ((hy - sy) * s) / n);
      if (far) { set(x, y, a1); set(x - 1, y, P.ink); }
      else { set(x - 1, y, P.ink); set(x, y, sleeve); set(x + 1, y, s < n - 1 ? a2 : sleeve); set(x + 2, y, P.ink); }
    }
    set(hx, hy + 1, far ? P.skinS : P.skin); set(hx + 1, hy + 1, far ? P.skinD : P.skinS);
    if (!far) { set(hx, hy + 2, P.ink); set(hx + 1, hy + 2, P.ink); }
  };
  drawArm(sh[0] - 3 - armSwing, top + 22, true);

  // ---- torso / coat ----
  const coatBot = top + spec.coatLen - spec.slouch;
  for (let y = top + 10; y <= coatBot; y++) {
    const flare = spec.coatLen > 26 && y > top + 22 ? 1 : 0;
    const x0 = torsoX - flare - (spec.puffy && y > top + 12 && y < top + 22 ? 1 : 0), x1 = torsoX + spec.width - 1 + flare;
    for (let x = x0; x <= x1; x++) {
      let c = x === x0 || x === x1 ? P.ink : x === x0 + 1 ? c1 : x >= x1 - 2 ? c2 : c0;
      if (y === coatBot) c = P.ink;
      if (spec.tee && y < top + 17 && x >= x1 - 3 && x < x1 - 1 && (y - top - 10) <= (x1 - 1 - x) * 3) c = spec.tee; // open coat, white tee
      if (spec.tie && x >= x1 - 3 && x <= x1 - 2 && y < top + 19) c = x === x1 - 2 ? spec.collar : spec.tie;  // shirt front + tie
      set(x, y, c);
    }
  }
  // collars
  if (spec.collar) for (let x = torsoX; x < torsoX + 6; x++) { set(x, top + 10, spec.collar); set(x, top + 11, x % 2 ? spec.collar : P.pale); }
  if (spec.collarUp) for (let y = top + 7; y <= top + 11; y++) { set(torsoX, y, P.ink); set(torsoX + 1, y, c2); set(torsoX + 2, y, c0); }

  if (spec.brace) for (let y = top + 17; y <= top + 19; y++) for (let x = torsoX; x < torsoX + spec.width; x++) set(x, y, x === torsoX || x === torsoX + spec.width - 1 || y === top + 19 ? spec.brace[1] : spec.brace[0]);
  if (spec.brace) for (let y = top + 11; y < top + 17; y++) set(torsoX + spec.width - 4, y, spec.brace[1]);  // shoulder strap
  if (spec.letter) { const lx = torsoX + spec.width - 4, ly = top + 13; for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [2, 1], [0, 2], [1, 2], [0, 3], [2, 3]]) set(lx + dx, ly + dy, spec.letter); }
  if (spec.pads) for (let y = top + 9; y <= top + 12; y++) for (let x = torsoX - 1; x <= torsoX + spec.width; x++) set(x, y, y === top + 9 || x === torsoX - 1 || x === torsoX + spec.width ? P.ink : x > torsoX + spec.width - 3 ? c2 : c0);
  if (spec.number) { const nx = torsoX + 3, ny = top + 14; for (const [dx, dy] of [[0, 0], [1, 0], [2, 0], [2, 1], [1, 2], [1, 3], [1, 4]]) set(nx + dx, ny + dy, spec.number); for (let x = torsoX + 1; x < torsoX + spec.width - 1; x++) set(x, top + 19, spec.number); }
  if (spec.longHair) { // hair falls down the back, over the sweater
    const hx0 = torsoX + Math.round((spec.width - 11) / 2) + 1, [h0, h1, h2] = spec.hair;
    for (let y = top + 9; y <= top + 17; y++) for (let x = hx0; x <= hx0 + 4 - (y > top + 15 ? 1 : 0); x++) set(x, y, x === hx0 || y === top + 17 ? P.ink : (x + y) % 3 === 0 ? h2 : x === hx0 + 1 ? h1 : h0);
  }
  // ---- head ----
  const head = HEADS[spec.head];
  const blink = kind === 'idle' && i === 3;
  const hx = torsoX + Math.round((spec.width - 11) / 2) + 1 + spec.slouch, hy = top;
  head.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') set(hx + x, hy + y, headColor(ch, spec, blink)); }));
  if (spec.glint && !blink) set(hx + 8, hy + 6, spec.glint);
  if (spec.cigar) { set(hx + 11, hy + 8, '#6b4528'); set(hx + 12, hy + 8, '#6b4528'); set(hx + 13, hy + 8, kind === 'idle' && i % 2 ? P.amberL : P.amber); if (kind === 'idle' && i > 1) set(hx + 13, hy + 6 - i, '#8592a8'); }

  // ---- near arm ----
  let hand;
  if (kind === 'interact') hand = [sh[0] + 3 + i * 2, top + 18 - i];
  else if (kind === 'pose' && spec.head === 'lebay') hand = [sh[0] + 6, top + 15 + (i % 2)];
  else if (kind === 'pose' && spec.head === 'worker') hand = [sh[0] + 5, top + 13];
  else if (kind === 'pose') hand = spec.head === 'arnieEarly' ? [hx + 8, top + 4 + (i % 2)] : spec.head === 'darnell' ? [sh[0] + 1, top + 19] : [sh[0] + 1, top + 21];
  else if (spec.carry) hand = [sh[0] + 3, top + 16];
  else hand = [sh[0] + armSwing, top + 22 + breathe];
  if (spec.carry && kind !== 'interact') { // the football, tucked under the arm: brown with a white lace
    for (let dx = -1; dx <= 3; dx++) for (let dy = -1; dy <= 1; dy++) if (!(Math.abs(dy) === 1 && (dx === -1 || dx === 3))) set(hand[0] + dx, hand[1] + dy, dy === -1 ? '#8a5a30' : '#6b4528');
    set(hand[0] + 1, hand[1] - 1, P.white); set(hand[0] + 2, hand[1] - 1, P.white); set(hand[0] + 4, hand[1], P.ink); set(hand[0] - 2, hand[1], P.ink);
  }
  drawArm(hand[0], hand[1], false);
  if (kind === 'pose' && spec.head === 'arnieLate') { set(hand[0], hand[1] + 1, c1); set(hand[0] + 1, hand[1] + 1, c1); } // hand in pocket
  return img;
}

export function paintCastSheet(spec) {
  const sheetImg = new Pix(24 * 8, 40 * 4);
  const put = (idx, f) => sheetImg.blit(f, (idx % 8) * 24, Math.floor(idx / 8) * 40);
  for (let i = 0; i < 4; i++) put(i, paintHuman(spec, 'idle', i));
  for (let i = 0; i < 8; i++) put(8 + i, paintHuman(spec, 'walk', i));
  for (let i = 0; i < 4; i++) put(16 + i, paintHuman(spec, 'interact', i));
  for (let i = 0; i < 4; i++) put(24 + i, paintHuman(spec, 'pose', i));
  return sheetImg;
}
