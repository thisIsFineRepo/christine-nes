// Touch controls for phones and tablets, plus click-to-confirm for a mouse. Standard mobile-game layout:
//   left:  a floating thumbstick. Put your thumb down anywhere on the left side and the stick appears under it;
//          drag to move/steer (8-way). Slide past the rim and the stick follows your thumb.
//   right: see-through action buttons: a big A, B beside it, and SELECT (hold to regenerate) above them.
//          Sliding a thumb between A and B works, and a thumb on the gap presses both.
//   top:   a pause button (START).
// A tap on the picture itself is A (advance dialogue, confirm).
// Shown the first time the page is touched (or straight away on a coarse-pointer device). It drives Input's
// virtual buttons, so every scene reads it exactly like a keyboard or gamepad. layoutTouch() also places the picture.
import { LABELS } from '../engine/input.js';

const CSS = `
  body.touch { position: fixed; inset: 0; overscroll-behavior: none; touch-action: none;
    -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; }
  body.touch #keys { display: none; }
  body.touch #wrap { position: fixed; }
  #pad { display: none; }
  body.touch #pad { display: block; }
  #pad > * { position: fixed; touch-action: none; }

  #stickzone { z-index: 1; }
  #stick { width: calc(var(--s) * 120px); height: calc(var(--s) * 120px); margin: calc(var(--s) * -60px) 0 0 calc(var(--s) * -60px);
    border-radius: 50%; background: rgba(255,255,255,.07); border: 2px solid rgba(255,255,255,.22); pointer-events: none; z-index: 2;
    opacity: .45; transition: opacity .15s; }
  #stick.live { opacity: 1; transition: none; }
  #knob { position: absolute; left: 50%; top: 50%; width: calc(var(--s) * 54px); height: calc(var(--s) * 54px);
    margin: calc(var(--s) * -27px) 0 0 calc(var(--s) * -27px); border-radius: 50%;
    background: rgba(255,255,255,.28); border: 2px solid rgba(255,255,255,.55); box-shadow: 0 2px 8px rgba(0,0,0,.5); }

  #ab { width: calc(var(--s) * 190px); height: calc(var(--s) * 150px); z-index: 2; }
  .pbtn { position: absolute; border-radius: 50%; display: grid; place-items: center; color: rgba(255,255,255,.9);
    font: bold calc(var(--s) * 22px) system-ui, sans-serif; text-shadow: 0 1px 2px #000;
    background: rgba(255,255,255,.10); border: 2px solid rgba(255,255,255,.35); }
  #pa { width: calc(var(--s) * 92px); height: calc(var(--s) * 92px); right: 0; bottom: 0; background: rgba(200,48,36,.30); border-color: rgba(255,120,100,.6); font-size: calc(var(--s) * 28px); }
  #pb { width: calc(var(--s) * 66px); height: calc(var(--s) * 66px); left: 0; bottom: calc(var(--s) * 8px); }
  .pbtn.on { background: rgba(255,255,255,.35) !important; transform: scale(.94); }

  .tbtn { height: calc(var(--s) * 36px); padding: 0 calc(var(--s) * 14px); border-radius: calc(var(--s) * 18px); z-index: 2;
    display: grid; place-items: center; color: rgba(255,255,255,.85); font: 600 calc(var(--s) * 12px) system-ui, sans-serif; letter-spacing: .5px;
    background: rgba(255,255,255,.10); border: 2px solid rgba(255,255,255,.3); text-shadow: 0 1px 2px #000; white-space: nowrap; }
  .tbtn.on { background: rgba(255,255,255,.35); }
  #pstart { width: calc(var(--s) * 40px); padding: 0; border-radius: 50%; height: calc(var(--s) * 40px); font-size: calc(var(--s) * 14px); }
  #pfull { width: calc(var(--s) * 40px); height: calc(var(--s) * 40px); padding: 0; border-radius: 50%; display: none; }
  body.can-full #pfull { display: grid; }
`;

export function attachTouch(input, canvas, onShow) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const pad = document.createElement('div'); pad.id = 'pad';
  pad.innerHTML = `<div id="stickzone"></div><div id="stick"><div id="knob"></div></div>
    <div id="ab"><div id="pb" class="pbtn">B</div><div id="pa" class="pbtn">A</div></div>
    <div id="psel" class="tbtn">⟲ SELECT</div>
    <div id="pstart" class="tbtn" aria-label="Pause (START)">❚❚</div>
    <div id="pfull" class="tbtn" aria-label="Full screen">⛶</div>`;
  document.body.appendChild(pad);
  const $ = id => pad.querySelector('#' + id);

  const show = () => {
    if (document.body.classList.contains('touch')) return;
    document.body.classList.add('touch'); LABELS.mode = 'pad';
    if (document.fullscreenEnabled) document.body.classList.add('can-full');
    onShow?.();
  };
  if (matchMedia?.('(pointer: coarse)').matches) show();
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') show(); }, true);

  const capture = (el, e) => { try { el.setPointerCapture(e.pointerId); } catch {} };   // keeps a sliding thumb on its control
  const press = (b, on) => {
    if (on) { input.vpress(b); if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(8); } else input.vrelease(b);
  };

  // SELECT and START: held while a finger is on them
  for (const [id, b] of [['psel', 'select'], ['pstart', 'start']]) {
    const el = $(id);
    const down = e => { e.preventDefault(); capture(el, e); el.classList.add('on'); press(b, true); };
    const up = e => { e.preventDefault(); el.classList.remove('on'); press(b, false); };
    el.addEventListener('pointerdown', down); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
  }

  // A and B: one zone, every finger tracked; a finger on the gap between them presses both
  const ab = $('ab'), btn = { a: $('pa'), b: $('pb') }, fingers = new Map(); let abHeld = new Set();
  const centre = (el, e) => { const r = el.getBoundingClientRect(); return [Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)), r.width / 2]; };
  const abUpdate = () => {
    const now = new Set(); for (const s of fingers.values()) for (const b of s) now.add(b);
    for (const b of abHeld) if (!now.has(b)) press(b, false);
    for (const b of now) if (!abHeld.has(b)) press(b, true);
    abHeld = now; for (const k of ['a', 'b']) btn[k].classList.toggle('on', now.has(k));
  };
  const abAim = e => {
    const [da, ra] = centre(btn.a, e), [db, rb] = centre(btn.b, e), hit = new Set();
    if (da < ra * 1.1) hit.add('a'); if (db < rb * 1.15) hit.add('b');
    if (!hit.size && da < ra * 1.9 && db < rb * 1.9 && Math.abs(da / ra - db / rb) < 0.45) { hit.add('a'); hit.add('b'); }   // on the gap: both
    if (!hit.size) hit.add(da / ra < db / rb ? 'a' : 'b');                                                                     // elsewhere: the nearer
    fingers.set(e.pointerId, hit); abUpdate();
  };
  ab.addEventListener('pointerdown', e => { e.preventDefault(); capture(ab, e); abAim(e); });
  ab.addEventListener('pointermove', e => { if (fingers.has(e.pointerId)) abAim(e); });
  const abEnd = e => { if (fingers.delete(e.pointerId)) abUpdate(); };
  ab.addEventListener('pointerup', abEnd); ab.addEventListener('pointercancel', abEnd); ab.addEventListener('lostpointercapture', abEnd);

  // floating thumbstick: appears where the thumb lands; the base follows a thumb that slides past the rim
  const zone = $('stickzone'), stick = $('stick'), knob = $('knob'); let held = new Set(), active = null, ox = 0, oy = 0;
  const radius = () => stick.getBoundingClientRect().width / 2 || 60;
  const set = dirs => {
    for (const d of held) if (!dirs.has(d)) press(d, false);
    for (const d of dirs) if (!held.has(d)) press(d, true);
    held = dirs;
  };
  const place = () => { stick.style.left = `${ox}px`; stick.style.top = `${oy}px`; };
  const aim = e => {
    const R = radius(); let dx = e.clientX - ox, dy = e.clientY - oy, d = Math.hypot(dx, dy);
    if (d > R) { ox += dx * (1 - R / d); oy += dy * (1 - R / d); place(); dx = e.clientX - ox; dy = e.clientY - oy; d = R; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    const dirs = new Set();
    if (d > R * 0.28) {
      const a = Math.atan2(dy, dx) * 180 / Math.PI;      // -180..180, 0 = right, 90 = down
      if (a > -67.5 && a < 67.5) dirs.add('right'); if (a > 112.5 || a < -112.5) dirs.add('left');
      if (a > 22.5 && a < 157.5) dirs.add('down'); if (a < -22.5 && a > -157.5) dirs.add('up');
    }
    set(dirs);
  };
  zone.addEventListener('pointerdown', e => {
    e.preventDefault(); if (active !== null) return; active = e.pointerId; capture(zone, e);
    ox = e.clientX; oy = e.clientY; place(); stick.classList.add('live'); aim(e);
  });
  zone.addEventListener('pointermove', e => { if (e.pointerId === active) aim(e); });
  const rest = () => { const h = stick.dataset; ox = +h.hx; oy = +h.hy; place(); knob.style.transform = ''; stick.classList.remove('live'); };
  const end = e => { if (e.pointerId !== active) return; active = null; set(new Set()); rest(); };
  zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end); zone.addEventListener('lostpointercapture', end);
  attachTouch.restStick = () => { if (active === null) rest(); };

  // leaving the page (a call, the app switcher) lets go of everything, so nothing stays held
  const releaseAll = () => {
    active = null; set(new Set()); rest(); fingers.clear(); abUpdate();
    for (const b of ['select', 'start']) input.vrelease(b); pad.querySelectorAll('.on').forEach(el => el.classList.remove('on'));
  };
  addEventListener('blur', releaseAll); document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });

  // full screen where the browser allows it (Android); on iPhone, "Add to Home Screen" gives the same
  $('pfull').addEventListener('pointerup', e => {
    e.preventDefault();
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
  });

  // the picture itself: a tap is A
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', e => { e.preventDefault(); input.vtap('a'); });
}

// Where everything goes for the current window. Returns the picture's scale and position in CSS pixels.
// Scaling snaps to whole device pixels when that costs little size, so the pixel art stays even.
export function layoutTouch(W, H) {
  const vw = innerWidth, vh = innerHeight, land = vw > vh;
  // the notch and the home bar: read from a probe padded by the safe-area insets
  let probe = document.getElementById('safe-probe');
  if (!probe) { probe = document.createElement('div'); probe.id = 'safe-probe';
    probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
    document.body.appendChild(probe); }
  const ps = getComputedStyle(probe), st = parseFloat(ps.paddingTop) || 0, sb = parseFloat(ps.paddingBottom) || 0, sl = parseFloat(ps.paddingLeft) || 0, sr = parseFloat(ps.paddingRight) || 0;
  const dpr = devicePixelRatio || 1;
  const snap = k => { const d = Math.floor(k * dpr); return d >= 2 && d / (k * dpr) >= 0.88 ? d / dpr : k; };
  const el = id => document.getElementById(id);
  const put = (id, x, y) => { const e = el(id); e.style.left = `${Math.round(x)}px`; e.style.top = `${Math.round(y)}px`; };
  const box = (id, x, y, w, h) => Object.assign(el(id).style, { left: `${Math.round(x)}px`, top: `${Math.round(y)}px`, width: `${Math.round(w)}px`, height: `${Math.round(h)}px` });
  const size = id => { const r = el(id).getBoundingClientRect(); return [r.width, r.height]; };
  const s = Math.max(0.8, Math.min(1.25, Math.min(vw, vh) / 380));
  document.documentElement.style.setProperty('--s', s);
  const [aw, ah] = size('ab'), [sw, sh] = size('psel'), [tw] = size('pstart');
  let k, x, y, hx, hy;
  if (!land) {
    // the picture across the top; the rest of the screen is for thumbs: stick on the left half, buttons on the right
    k = snap(Math.min((vw - 4) / W, (vh - st - sb - 250 * s) / H)); x = (vw - W * k) / 2; y = st + 4;
    const top = y + H * k, bot = vh - sb, mid = (top + bot) / 2 + 20 * s;
    box('stickzone', 0, top, vw * 0.5, bot - top);
    hx = sl + Math.max(80 * s, vw * 0.24); hy = Math.min(mid, bot - 80 * s);
    put('ab', vw - sr - aw - 16 * s, Math.min(mid - ah / 2, bot - ah - 18 * s));
    put('psel', vw - sr - sw - 16 * s, Math.max(top + 14 * s, Math.min(mid - ah / 2, bot - ah - 18 * s) - sh - 18 * s));
    put('pstart', sl + 12 * s, top + 12 * s);
    put('pfull', vw - sr - tw - 12 * s, top + 12 * s);
    if (el('psel').getBoundingClientRect().top < top + 60 * s) put('pfull', vw / 2 - tw / 2, top + 12 * s);
  } else {
    // the picture as tall as the screen; the controls float over the sides
    k = snap(Math.min((vh - st - sb) / H, (vw - sl - sr) / W)); x = (vw - W * k) / 2; y = (vh - H * k) / 2;
    box('stickzone', 0, 0, vw * 0.42, vh);
    hx = sl + Math.max(90 * s, (x - sl) / 2); hy = vh * 0.66;
    put('ab', vw - sr - aw - 14 * s, vh - sb - ah - 14 * s);
    put('psel', vw - sr - sw - 14 * s, vh - sb - ah - sh - 30 * s);
    put('pstart', sl + 12 * s, st + 10 * s);
    put('pfull', vw - sr - tw - 12 * s, st + 10 * s);
  }
  const stick = el('stick'); stick.dataset.hx = hx; stick.dataset.hy = hy;
  attachTouch.restStick?.();
  return { k, x, y };
}
