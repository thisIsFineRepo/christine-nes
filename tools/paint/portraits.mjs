// 64x64 native-pixel cinematic portraits of the CHRISTINE (1983) cast, newly drawn from the reference
// stills in References/Characters (likeness studies, not traced). A shared face builder keeps Arnie's
// identity identical across his two looks: same skull, eye line, long nose and mouth placement.
import { Pix, bayer, hash2 } from '../lib/pix.mjs';
import { P } from '../lib/palette.mjs';

const SKIN4 = [P.skinD, P.skinS, P.skin, P.skinL];

function backdrop(img, a, b, c, fx = 44, fy = 20) {
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const t = Math.hypot(x - fx, y - fy) / 60;
    img.set(x, y, bayer(x, y) < 1 - t * 1.4 ? b : bayer(x, y) < 1.4 - t * 1.4 ? a : c);
  }
}

// face(img, {cx, cy, rx, ry, jaw, rim})
function face(img, o) {
  const { cx, cy, rx, ry } = o;
  const mask = (x, y) => {
    const dy = (y + 0.5 - cy) / ry;
    let hw = rx * Math.sqrt(Math.max(0, 1 - Math.min(1, dy) ** 2));
    if (y > cy + 3) hw *= 1 - Math.pow((y - cy - 3) / (ry - 3), 1.7) * (o.jaw ?? 0.42);
    return Math.abs(x + 0.5 - cx) <= hw && y >= cy - ry && y <= cy + ry;
  };
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    if (!mask(x, y)) continue;
    const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
    const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny * 0.6));
    const d = nx * 0.55 - ny * 0.35 + nz * 0.75;
    let i = d > 0.92 ? 3 : d > 0.55 ? 2 : d > 0.2 ? 1 : 0;
    if (i === 1 && bayer(x, y) < (d - 0.2) / 0.35 - 0.5) i = 2;
    img.set(x, y, SKIN4[i]);
    if (o.rim && !mask(x - 1, y) && nx < -0.4) img.set(x, y, o.rim);
  }
  for (let y = 0; y < 64; y++) for (let x = 1; x < 64; x++) if (mask(x, y) && !mask(x - 1, y) && !o.rim) img.set(x - 1, y, P.ink);
  return mask;
}

function eyes(img, cx, ey, o = {}) {
  for (const ex of [cx - 7, cx + 6]) {
    const near = ex > cx, w = near ? 5 : 4;
    for (let i = 0; i < w; i++) { img.set(ex - 2 + i, ey, P.white); img.set(ex - 2 + i, ey - 1, P.ink); }
    if (o.lashes) { img.set(ex - 3, ey - 1, P.ink); img.set(ex - 2 + w, ey - 2, P.ink); img.set(ex - 3 + w, ey - 2, P.ink); }
    if (o.wide) for (let i = 0; i < w; i++) img.set(ex - 2 + i, ey + 1, i === 0 || i === w - 1 ? P.skinS : P.white);
    img.set(ex - 3, ey, P.skinD); img.set(ex - 2 + w, ey, P.skinD);
    const ix = ex - 1 + (near ? 1 : 0) + (o.look || 0);
    const iris = o.iris || '#3a2a1c';
    img.set(ix, ey, iris); img.set(ix + 1, ey, iris);
    if (o.wide) { img.set(ix, ey + 1, iris); img.set(ix + 1, ey + 1, P.ink); }
    else { img.set(ix, ey + 1, P.skinS); img.set(ix + 1, ey + 1, P.skinS); }
    img.set(ix + 1, ey, o.glint || P.ink);
    if (o.age) for (let i = 0; i < w; i++) img.set(ex - 2 + i, ey + 2, i % 2 ? P.skinS : P.skin);
    const by = ey - 3 - (o.browRaise || 0);
    for (let i = -1; i < w + 1; i++) {
      const tilt = o.browTilt ? Math.round(((near ? i : w - i) - w / 2) * o.browTilt * 0.25) : 0;
      img.set(ex - 2 + i, by + tilt, o.brow || P.ink);
      if (o.heavyBrow) img.set(ex - 2 + i, by + tilt + 1, o.brow || P.ink);
    }
  }
}

function nose(img, cx, y0, len = 7, wide = 0) {
  for (let y = y0; y < y0 + len; y++) { img.set(cx + 1, y, P.skinL); img.set(cx - 1, y, P.skinS); }
  img.set(cx, y0 + len, P.skinL); img.set(cx + 1, y0 + len, P.skinL);
  img.set(cx - 2 - wide, y0 + len, P.skinD); img.set(cx - 1, y0 + len + 1, P.skinD); img.set(cx + 2 + wide, y0 + len + 1, P.skinS);
  img.set(cx - 2, y0 + len - 1, P.skinS);
  if (wide) { img.set(cx + 2, y0 + len, P.skinL); img.set(cx - 3, y0 + len + 1, P.skinD); }
}

function mouth(img, cx, y, kind, lip = null) {
  const L = cx - 4, R = cx + 4;
  for (let x = L; x <= R; x++) {
    let yy = y;
    if (kind === 'smirk' && x > cx + 1) yy = y - Math.floor((x - cx - 1) / 2);
    if (kind === 'unsure' && (x === L || x === R)) yy = y + 1;
    if (kind === 'frown' && (x <= L + 1 || x >= R - 1)) yy = y + 1;
    if (kind === 'smile' && (x <= L + 1 || x >= R - 1)) yy = y - 1;
    img.set(x, yy, P.skinD);
    if (x > L && x < R) img.set(x, yy + 2, lip ? (x > cx ? lip[1] : lip[0]) : x > cx ? P.skinL : P.skin);
  }
  if (kind === 'smile') for (let x = L + 2; x <= R - 2; x++) img.set(x, y + 1, P.white);
  if (kind === 'firm' || kind === 'frown') { img.set(L - 1, y + 1, P.skinS); img.set(R + 1, y + 1, P.skinS); }
}

function shoulders(img, colors, neck = true, y0 = 48) {
  const [c0, c1, c2] = colors;
  if (neck) for (let y = 42; y < 54; y++) for (let x = 26; x <= 37; x++) img.set(x, y, x < 29 ? P.skinD : x > 34 ? P.skin : P.skinS);
  img.poly([[2, 64], [8, y0 + 4], [22, y0], [42, y0], [56, y0 + 4], [62, 64]], (x, y) => (x < 16 ? c1 : x > 46 ? c2 : c0));
}

// Thick dark-rimmed eyeglasses with white tape across the bridge (Arnie, before).
function glasses(img, cx, ey, tape = true) {
  const F = '#0e0d12', T = '#efede4';
  for (const [gx, w] of [[cx - 7, 11], [cx + 6, 12]]) {
    const x0 = gx - Math.floor(w / 2), x1 = x0 + w - 1, y0 = ey - 4, y1 = ey + 4;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const corner = (x === x0 || x === x1) && (y === y0 || y === y1);
      if (corner) continue;
      const rim = x <= x0 + 1 || x >= x1 - 1 || y === y0 || y === y0 + 1 || y === y1;
      if (rim) img.set(x, y, F);
      else if (bayer(x, y) < 0.18) img.set(x, y, P.glassH);    // lens catch-light, eye shows through
    }
  }
  for (let x = cx - 1; x <= cx + 1; x++) { img.set(x, ey - 2, F); img.set(x, ey - 1, F); }
  if (tape) for (let x = cx - 2; x <= cx + 2; x++) for (let y = ey - 3; y <= ey; y++) img.set(x, y, (x + y) % 3 ? T : '#cfcabb'); // tape
  img.hline(cx - 18, cx - 13, ey - 2, F); img.hline(cx + 13, cx + 19, ey - 2, F);       // temples
}

// Wavy volume hair: many overlapping curls inside an ellipse, lit from the upper right.
function curls(img, cx, cy, rx, ry, cols, seed, keep = () => true) {
  const [dk, md, lt] = cols;
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const e = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (e > 1 || !keep(x, y)) continue;
    const wave = Math.sin(x * 0.9 + y * 0.45 + hash2(x >> 2, y >> 2, seed) * 5);
    const lit = (x - cx) / rx - (y - cy) / ry * 0.6;
    let c = wave > 0.55 ? (lit > 0.1 ? lt : md) : wave < -0.5 ? dk : md;
    if (e > 0.92 && hash2(x, y, seed + 1) < 0.45) continue;           // ragged outer edge
    img.set(x, y, c);
  }
}

export function paintPortrait(who) {
  const img = new Pix(64, 64);
  const cx = 32, cy = 30;
  const HAIR_A = ['#0d0a0a', '#241a16', '#4a3a32'];                    // Arnie: near-black brown
  if (who === 'arnieEarly') {
    backdrop(img, P.amberD, P.brickD, P.ink);
    shoulders(img, ['#8fa3b6', '#5d7186', '#bccad6']);                  // pale blue-gray zip jacket
    img.poly([[22, 48], [32, 58], [42, 48], [38, 64], [26, 64]], '#d8cdb0'); // beige shirt, open collar
    img.line(22, 48, 31, 57, '#9e9480'); img.line(42, 48, 33, 57, '#9e9480');
    img.poly([[12, 64], [16, 47], [25, 51], [24, 64]], '#bccad6'); img.poly([[52, 64], [48, 47], [39, 51], [40, 64]], '#8fa3b6');
    img.line(16, 47, 25, 51, P.ink); img.line(48, 47, 39, 51, P.ink);
    face(img, { cx, cy: cy + 1, rx: 12, ry: 17, jaw: 0.5 });
    // flat, combed-down dark hair with a side part and fringe across the brow
    img.poly([[19, 27], [18, 14], [22, 7], [32, 4], [42, 5], [47, 11], [46, 22], [43, 18], [38, 16], [26, 17], [21, 21], [20, 28]], (x, y) => ((x * 3 + y) % 11 === 0 ? HAIR_A[2] : (x + y) % 4 ? HAIR_A[1] : HAIR_A[0]));
    for (let x = 21; x < 44; x++) { const len = 2 + Math.floor(hash2(x, 0, 19) * 2) + (x > 34 ? 1 : 0); for (let y = 17; y < 17 + len; y++) img.set(x, y, y === 16 + len ? HAIR_A[0] : HAIR_A[1]); }
    img.line(36, 5, 40, 12, HAIR_A[0]);                                // the part
    eyes(img, cx, 30, { browTilt: 2, browRaise: 1, brow: HAIR_A[0], look: 1 });
    glasses(img, cx, 30);
    nose(img, cx, 31, 8);
    mouth(img, cx + 1, 43, 'unsure');
    img.ellipse(19, 31, 2, 4, P.skinS); img.ellipse(45, 31, 2, 4, P.skin); img.set(45, 31, P.skinS);   // prominent ears
  } else if (who === 'arnieMid') {
    // the same face mid-change: tape gone from the glasses, hair pushed up off the brow, steadier gaze,
    // and Christine's red starting to creep into his light
    backdrop(img, P.furyD, P.brickD, P.ink, 44, 14);
    shoulders(img, ['#8fa3b6', '#5d7186', '#bccad6']);
    img.poly([[22, 48], [32, 58], [42, 48], [38, 64], [26, 64]], '#d8cdb0');
    img.line(22, 48, 31, 57, '#9e9480'); img.line(42, 48, 33, 57, '#9e9480');
    img.poly([[12, 64], [16, 47], [25, 51], [24, 64]], '#bccad6'); img.poly([[52, 64], [48, 47], [39, 51], [40, 64]], '#8fa3b6');
    img.line(16, 47, 25, 51, P.ink); img.line(48, 47, 39, 51, P.ink);
    face(img, { cx, cy: cy + 1, rx: 12, ry: 17, jaw: 0.5, rim: P.furyD });
    img.poly([[19, 27], [17, 14], [21, 6], [30, 2], [41, 2], [47, 8], [48, 18], [46, 22], [43, 17], [36, 14], [26, 15], [21, 20], [20, 28]], (x, y) => {
      const streak = (x * 2 - y) % 9;
      return streak === 0 ? HAIR_A[2] : streak < 4 ? HAIR_A[1] : HAIR_A[0];
    });
    for (let x = 22; x < 30; x++) for (let y = 15; y < 15 + (x < 26 ? 3 : 2); y++) img.set(x, y, HAIR_A[1]); // a last fallen lock
    eyes(img, cx, 30, { browTilt: 0, brow: HAIR_A[0], look: 0 });
    glasses(img, cx, 30, false);
    nose(img, cx, 31, 8);
    mouth(img, cx + 1, 43, 'firm');
    img.ellipse(19, 31, 2, 4, P.skinS); img.ellipse(45, 31, 2, 4, P.skin); img.set(45, 31, P.skinS);
  } else if (who === 'arnieLate') {
    backdrop(img, P.furyD, P.furyK, P.ink, 46, 18);                     // Christine's red in the dark
    shoulders(img, ['#1e1e26', '#0a0a0e', '#3a3d4e']);                  // black leather jacket
    img.poly([[24, 49], [40, 49], [36, 64], [28, 64]], '#231c22');      // black shirt, open
    img.poly([[24, 49], [32, 60], [40, 49]], P.skinS); img.line(28, 52, 32, 59, P.skinD);
    img.poly([[10, 64], [14, 45], [25, 50], [27, 64]], '#3a3d4e'); img.poly([[54, 64], [50, 45], [39, 50], [37, 64]], '#16161c'); // wide lapels
    img.line(14, 45, 25, 50, P.ink); img.line(50, 45, 39, 50, P.ink);
    for (const [x, y] of [[18, 50], [19, 52], [47, 51]]) img.set(x, y, '#6a6f86');                    // leather sheen
    face(img, { cx, cy: cy + 1, rx: 12, ry: 17, jaw: 0.5, rim: P.furyL });
    // thick dark hair swept up and back, high volume over the forehead
    img.poly([[18, 27], [16, 13], [20, 5], [28, 0], [40, 0], [48, 5], [50, 14], [47, 22], [44, 16], [36, 13], [26, 14], [21, 19], [20, 28]], (x, y) => {
      const streak = (x * 2 - y) % 8;
      return streak === 0 ? HAIR_A[2] : streak < 3 ? HAIR_A[1] : HAIR_A[0];
    });
    for (let x = 27; x < 45; x++) img.set(x, 2 + Math.floor(Math.abs(x - 36) / 5), '#6a5448');          // gloss
    img.rect(19, 22, 2, 10, HAIR_A[0]); img.rect(44, 21, 2, 9, HAIR_A[0]);                              // sideburns
    eyes(img, cx, 30, { brow: HAIR_A[0], heavyBrow: true, browTilt: -2, glint: P.furyL, iris: '#2a1c18' });
    nose(img, cx, 31, 8);
    mouth(img, cx + 1, 43, 'smirk');
    img.ellipse(19, 31, 2, 4, P.furyD); img.ellipse(45, 31, 2, 4, P.skin); img.set(45, 31, P.skinS);
    for (let y = 37; y < 41; y++) { img.set(22, y, P.skinD); img.set(42, y, P.skinS); }               // hollow cheeks
  } else if (who === 'darnell') {
    backdrop(img, P.amberD, P.woodD, P.ink, 40, 10);
    shoulders(img, ['#5b5f68', '#363940', '#80858e'], true, 47);         // rumpled gray suit
    img.poly([[24, 48], [40, 48], [37, 64], [27, 64]], '#e6e2d6');      // white shirt
    img.poly([[30, 50], [34, 50], [35, 64], [29, 64]], '#3a1a1e'); img.set(32, 51, '#5a2a30');   // dark tie
    img.poly([[10, 64], [15, 46], [26, 50], [28, 64]], '#80858e'); img.poly([[54, 64], [49, 46], [38, 50], [36, 64]], '#363940');
    img.line(15, 46, 26, 50, P.ink); img.line(49, 46, 38, 50, P.ink);
    face(img, { cx: cx + 1, cy: cy + 3, rx: 16, ry: 17, jaw: 0.12 });   // broad, heavy jowls
    // bald crown; wiry gray fringe above the ears
    curls(img, 16, 25, 5, 8, ['#5a5c60', '#8f9196', '#c4c6c8'], 7);
    curls(img, 49, 24, 5, 8, ['#5a5c60', '#8f9196', '#c4c6c8'], 8);
    for (let x = 24; x < 42; x++) if (hash2(x, 1, 3) < 0.35) img.set(x, 15 + Math.round(Math.abs(x - 33) * 0.25), '#8f9196'); // stray wisps
    for (let x = 26; x < 40; x++) img.set(x, 21 + (x % 5 === 0 ? 1 : 0), P.skinS);                   // forehead furrow
    eyes(img, cx + 1, 31, { age: true, brow: '#4a4a4e', heavyBrow: true, browTilt: 3, iris: '#2a2420' });
    nose(img, cx + 1, 31, 8, 1);
    mouth(img, cx + 2, 44, 'frown');
    img.line(22, 38, 24, 46, P.skinS); img.line(43, 40, 41, 47, P.skinS);                               // jowl lines
    for (let x = 25; x < 41; x++) img.set(x, 49, P.skinS);                                              // double chin
    // cigar at the corner of the mouth, ember glowing
    img.line(37, 45, 47, 47, '#6b4528'); img.line(37, 46, 47, 48, '#3a2416');
    img.set(48, 47, P.amberL); img.set(48, 48, P.amber); img.set(49, 46, '#8592a880'); img.set(50, 44, '#8592a860');
    img.ellipse(16, 33, 2, 4, P.skinS); img.ellipse(50, 33, 2, 4, P.skin);
  } else if (who === 'dennis') {
    backdrop(img, P.amberD, '#3a3328', P.ink, 40, 14);
    shoulders(img, ['#b52832', '#6d1425', '#e35042']);                  // red varsity jacket body
    img.poly([[2, 64], [8, 52], [16, 49], [18, 64]], '#c9c6bc'); img.poly([[62, 64], [56, 52], [48, 49], [46, 64]], '#e6e2d6'); // pale leather sleeves
    img.poly([[20, 47], [44, 47], [40, 56], [24, 56]], '#8a8d94');      // gray hoodie hood + collar
    img.poly([[24, 50], [40, 50], [36, 64], [28, 64]], '#1f2740');      // navy tee
    img.line(26, 50, 25, 60, '#e6e2d6'); img.line(38, 50, 39, 60, '#e6e2d6');                         // hoodie strings
    for (let x = 16; x < 48; x++) img.set(x, 48 + (x < 20 || x > 44 ? 1 : 0), '#e6e2d6');            // knit trim
    face(img, { cx, cy: cy + 1, rx: 13, ry: 16, jaw: 0.35 });
    // short, tousled light-brown hair
    curls(img, 32, 15, 16, 9, ['#5e4228', '#8a6640', '#b8935e'], 21, (x, y) => y < 21 || x < 19 || x > 45);
    for (let x = 22; x < 44; x++) if (hash2(x, 2, 5) < 0.5) img.set(x, 19 + (x % 3 ? 0 : 1), '#8a6640'); // fringe flick
    eyes(img, cx, 30, { brow: '#5e4228', heavyBrow: false, iris: '#4f86b8', glint: P.white, browRaise: 1 });
    nose(img, cx, 30, 7);
    mouth(img, cx + 1, 41, 'smile');
    img.ellipse(19, 31, 2, 3.5, P.skinS); img.ellipse(46, 31, 2, 3.5, P.skin); img.set(46, 31, P.skinS);
  } else if (who === 'leigh') {
    backdrop(img, '#1d3a44', P.night, P.ink, 46, 20);                   // rainy drive-in blue
    curls(img, 32, 34, 23, 26, ['#3e1e14', '#6e3a22', '#a0603a'], 31);  // big wavy auburn hair behind
    shoulders(img, ['#e8bfb4', '#b48c84', '#f6d8ce'], true, 50);        // pale pink top
    face(img, { cx, cy: cy + 2, rx: 12, ry: 15, jaw: 0.5 });
    curls(img, 32, 17, 15, 8, ['#3e1e14', '#6e3a22', '#a0603a'], 33, (x, y) => y < 22);               // bangs
    curls(img, 18, 36, 6, 15, ['#3e1e14', '#6e3a22', '#a0603a'], 35); curls(img, 46, 36, 6, 15, ['#3e1e14', '#6e3a22', '#a0603a'], 37);
    eyes(img, cx, 31, { lashes: true, wide: true, iris: '#4a7aa8', brow: '#4a2a1a', browRaise: 2 });
    nose(img, cx, 32, 6);
    mouth(img, cx + 1, 42, 'unsure', ['#b8655c', '#d98a7e']);
    for (const [x, y] of [[24, 38], [40, 38]]) { img.set(x, y, '#e89a88'); img.set(x + 1, y, '#e89a88'); } // flush
  } else if (who === 'buddy') {
    // Buddy Repperton: a narrow, hard face under shaggy dirty-blond hair parted in the middle, heavy-lidded
    // eyes, a sneer, stubble; faded denim jacket over a dark tee. Lit from below in red.
    const BH = ['#7a6238', '#b89a5a', '#d8c08a'];
    backdrop(img, P.furyD, '#2a1010', P.ink, 44, 16);
    curls(img, 32, 30, 20, 24, BH, 41);                                                     // hair behind, to the collar
    shoulders(img, ['#4a6a9a', '#2e4466', '#6a8ab8']);
    img.poly([[24, 49], [40, 49], [36, 64], [28, 64]], '#24242c');
    img.poly([[10, 64], [14, 46], [25, 50], [27, 64]], '#6a8ab8'); img.poly([[54, 64], [50, 46], [39, 50], [37, 64]], '#2e4466'); // denim collar
    img.line(14, 46, 25, 50, P.ink); img.line(50, 46, 39, 50, P.ink);
    for (const [x, y] of [[18, 56], [20, 58], [46, 57]]) img.set(x, y, '#8aa6c8');                 // worn seams
    face(img, { cx, cy: cy + 1, rx: 11, ry: 17, jaw: 0.6, rim: P.furyD });
    curls(img, 32, 13, 15, 8, BH, 43, (x, y) => y < 17 || x < 21 || x > 43);                     // crown, falling to the sides
    for (let x = 22; x < 43; x++) if (hash2(x, 3, 9) < 0.55) img.set(x, 17 + (x % 4 === 0 ? 1 : 0), BH[1]);            // ragged fringe
    img.line(32, 6, 31, 14, BH[0]); img.line(33, 6, 33, 12, BH[0]);                                 // middle part
    curls(img, 17, 34, 4, 14, BH, 45, (x) => x < 21); curls(img, 47, 34, 4, 14, BH, 47, (x) => x > 43); // locks beside the jaw
    eyes(img, cx, 30, { brow: BH[0], heavyBrow: true, browTilt: -2, iris: '#5a7a8a', glint: P.furyL });
    for (const ex of [cx - 7, cx + 6]) for (let i = -2; i < 3; i++) img.set(ex + i, 29, P.skinS);   // heavy lids
    nose(img, cx, 31, 8);
    mouth(img, cx + 1, 43, 'smirk');
    for (let y = 40; y < 50; y++) for (let x = 22; x < 43; x++) if (img.get(x, y) === img.get(cx, 38) && bayer(x, y) < 0.18) img.set(x, y, P.skinS); // stubble
  } else if (who === 'junkins') {
    // Det. Rudolph Junkins: a long, gaunt, weathered face; deep-set tired eyes under a creased brow; thin
    // sandy-gray hair combed back off a high forehead; a rumpled tan suit, white shirt, loosened dark tie.
    const JH = ['#5a4e3a', '#8a7a5a', '#b4a47e'];
    backdrop(img, '#3a4a5a', '#24303c', P.ink, 46, 14);
    shoulders(img, ['#a8946a', '#7a6a48', '#c8b48a']);
    img.poly([[25, 48], [39, 48], [35, 64], [29, 64]], '#e6e2d6');                                 // shirt
    img.poly([[30, 50], [34, 50], [35, 64], [29, 64]], '#3a2a2a'); img.line(32, 50, 32, 63, '#5a3a3a'); // loosened tie
    img.poly([[10, 64], [15, 47], [26, 49], [29, 64]], '#c8b48a'); img.poly([[54, 64], [49, 47], [38, 49], [35, 64]], '#7a6a48'); // lapels
    img.line(15, 47, 26, 49, P.ink); img.line(49, 47, 38, 49, P.ink);
    face(img, { cx, cy: cy + 2, rx: 10, ry: 19, jaw: 0.5 });
    // thin hair combed straight back: sparse strands over the crown, scalp showing between them
    for (let y = 12; y < 22; y++) for (let x = 21; x < 44; x++) {
      const e = Math.hypot((x + 0.5 - cx) / 11, (y + 0.5 - 21) / 10); if (e > 1 || y > 21 - (1 - Math.abs(x - cx) / 12) * 3) continue;
      const strand = (x + Math.round((y - 12) * 0.35)) % 3;
      if (strand === 0) img.set(x, y, y < 14 ? JH[0] : JH[1]); else if (strand === 1 && hash2(x, y, 52) < 0.6) img.set(x, y, JH[2]);
    }
    for (let y = 18; y < 30; y++) { img.set(21, y, JH[0]); img.set(22, y, JH[1]); img.set(42, y, JH[1]); img.set(43, y, JH[0]); }   // short at the temples
    for (const [ex, c] of [[20, P.skinS], [44, P.skin]]) for (let y = 28; y < 36; y++) img.set(ex, y, c);                            // ears
    for (const y of [17, 20]) for (let x = 25; x < 40; x++) if ((x + y) % 3) img.set(x, y, P.skinS);  // creased forehead
    eyes(img, cx, 29, { age: true, brow: JH[0], heavyBrow: true, browTilt: 1, iris: '#5a6a7a', glint: '#c8d4e0' });
    for (const ex of [cx - 7, cx + 6]) for (let i = -2; i < 3; i++) { img.set(ex + i, 28, P.skinD); img.set(ex + i, 32, P.skinS); } // deep sockets, bags
    nose(img, cx, 30, 10);
    mouth(img, cx, 44, 'firm');
    img.line(23, 33, 25, 46, P.skinD); img.line(41, 33, 39, 46, P.skinS);                          // hollow cheeks
    img.line(27, 41, 26, 46, P.skinS); img.line(37, 41, 38, 46, P.skinS);                          // lines beside the mouth
  } else if (who === 'lebay') {
    // George LeBay: an old man in a sun-bleached yard. Long gray hair, a full gray beard, pale blue eyes,
    // deep lines, a sleeveless undershirt with the back brace's strap over one shoulder
    backdrop(img, '#6a7a4a', '#4a5a34', P.ink, 46, 12);
    shoulders(img, [P.skinS, P.skinD, P.skin], false, 50);
    img.poly([[18, 64], [20, 52], [44, 52], [46, 64]], '#d8cdb0');                        // undershirt
    img.line(20, 52, 18, 64, '#a89c80'); img.line(44, 52, 46, 64, '#ece4cc');
    img.poly([[40, 50], [45, 50], [47, 64], [42, 64]], '#c8b48a'); img.line(40, 50, 42, 64, '#8a7650'); // brace strap
    curls(img, 19, 26, 10, 16, ['#6a6a64', '#9a9a92', '#c8c8c0'], 21);                   // long hair falls behind the face
    curls(img, 47, 25, 8, 14, ['#6a6a64', '#9a9a92', '#c8c8c0'], 22);
    face(img, { cx: cx + 1, cy: cy + 1, rx: 13, ry: 18, jaw: 0.55 });
    curls(img, 33, 9, 15, 7, ['#6a6a64', '#9a9a92', '#c8c8c0'], 23, (x, y) => y < 13 || (y < 17 && Math.abs(x - 33) > 9)); // thin crown
    for (let x = 22; x < 44; x++) for (let y = 19; y < 23; y++) if ((x * 3 + y * 5) % 11 === 0) img.set(x, y, P.skinS);  // forehead lines
    eyes(img, cx + 1, 29, { age: true, brow: '#c8c8c0', heavyBrow: true, browTilt: -2, iris: '#6a9ab8', glint: '#c8e4f0' });
    nose(img, cx + 1, 29, 9, 1);
    curls(img, 33, 47, 13, 11, ['#7a7a72', '#b4b2a8', '#dcdad0'], 24, (x, y) => y > 37); // full beard
    curls(img, 33, 39, 9, 3, ['#7a7a72', '#b4b2a8', '#dcdad0'], 25);                    // moustache
    mouth(img, cx + 2, 42, 'smile');
    img.line(21, 34, 23, 40, P.skinD); img.line(44, 34, 42, 40, P.skinS);                // weathered cheeks
    img.ellipse(18, 31, 2, 4, P.skinS);
  }
  for (let i = 0; i < 64; i++) { img.set(i, 0, P.ink); img.set(i, 63, P.ink); img.set(0, i, P.ink); img.set(63, i, P.ink); }
  return img;
}
