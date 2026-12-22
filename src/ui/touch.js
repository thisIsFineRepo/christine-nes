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
  html.touch { touch-action: none; overscroll-behavior: none; }
  body.touch { position: fixed; inset: 0; overscroll-behavior: none; touch-action: none;
    -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent;
    background: radial-gradient(ellipse at 50% 100%, #1a0d10 0%, #08080c 55%, #030408 100%); }
  body.touch #keys { display: none; }
  body.touch #wrap { position: fixed; box-shadow: 0 0 0 1px rgba(255,255,255,.05), 0 10px 40px rgba(0,0,0,.8); }
  #pad { display: none; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  body.touch #pad { display: block; }
  #pad > * { position: fixed; touch-action: none; }
  #pad svg { display: block; }

  /* the thumbstick: a glass ring with direction chevrons, and a weighted knob */
  #stickzone { z-index: 1; }
  #stick { width: calc(var(--s) * 150px); height: calc(var(--s) * 150px); margin: calc(var(--s) * -75px) 0 0 calc(var(--s) * -75px);
    border-radius: 50%; pointer-events: none; z-index: 2; opacity: .5; transition: opacity .2s;
    background: radial-gradient(circle, rgba(255,255,255,.02) 0 45%, rgba(255,255,255,.08) 70%, rgba(255,255,255,.03) 71%);
    border: 1.5px solid rgba(255,255,255,.2); box-shadow: inset 0 0 24px rgba(0,0,0,.6), 0 4px 18px rgba(0,0,0,.4);
    -webkit-backdrop-filter: blur(3px); backdrop-filter: blur(3px); }
  #stick.live { opacity: 1; transition: none; }
  #stick .chev { position: absolute; left: 50%; top: 50%; width: calc(var(--s) * 14px); height: calc(var(--s) * 14px); opacity: .35; transition: opacity .1s; }
  #stick .chev svg { width: 100%; height: 100%; }
  #stick .chev.lit { opacity: 1; filter: drop-shadow(0 0 4px #ff5a46); }
  #knob { position: absolute; left: 50%; top: 50%; width: calc(var(--s) * 64px); height: calc(var(--s) * 64px);
    margin: calc(var(--s) * -32px) 0 0 calc(var(--s) * -32px); border-radius: 50%;
    background: radial-gradient(circle at 38% 30%, #5a5f6c, #2a2d35 55%, #17191e);
    border: 1.5px solid rgba(255,255,255,.28); box-shadow: 0 6px 14px rgba(0,0,0,.55), inset 0 1px 0 rgba(255,255,255,.25); }
  #knob::after { content: ''; position: absolute; inset: 28%; border-radius: 50%; background: radial-gradient(circle at 40% 35%, #3a3e48, #1e2026); box-shadow: inset 0 1px 2px rgba(0,0,0,.6); }
  #stick.live #knob { border-color: rgba(255,110,90,.75); box-shadow: 0 6px 14px rgba(0,0,0,.55), 0 0 16px rgba(255,70,50,.35), inset 0 1px 0 rgba(255,255,255,.25); }

  /* action buttons: glass discs, red for A */
  #ab { width: calc(var(--s) * 200px); height: calc(var(--s) * 160px); z-index: 2; }
  .pbtn { position: absolute; border-radius: 50%; display: grid; place-items: center; color: #fff;
    font-weight: 800; letter-spacing: -.5px; text-shadow: 0 1px 3px rgba(0,0,0,.7);
    background: radial-gradient(circle at 35% 28%, rgba(255,255,255,.22), rgba(255,255,255,.06) 55%, rgba(0,0,0,.15));
    border: 1.5px solid rgba(255,255,255,.35); box-shadow: 0 6px 16px rgba(0,0,0,.5), inset 0 -3px 8px rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,.3);
    -webkit-backdrop-filter: blur(3px); backdrop-filter: blur(3px); transition: transform .08s, box-shadow .08s; }
  .pbtn span { font-size: calc(var(--s) * 9px); font-weight: 700; letter-spacing: 1px; opacity: .7; position: absolute; bottom: 17%; }
  #pa { width: calc(var(--s) * 96px); height: calc(var(--s) * 96px); right: 0; bottom: 0; font-size: calc(var(--s) * 34px);
    background: radial-gradient(circle at 35% 28%, rgba(255,150,130,.55), rgba(196,38,28,.55) 55%, rgba(110,14,10,.6));
    border-color: rgba(255,160,140,.7); }
  #pb { width: calc(var(--s) * 70px); height: calc(var(--s) * 70px); left: 0; bottom: calc(var(--s) * 10px); font-size: calc(var(--s) * 24px); }
  .pbtn.on { transform: scale(.9); box-shadow: 0 2px 6px rgba(0,0,0,.5), 0 0 22px rgba(255,255,255,.35), inset 0 2px 8px rgba(0,0,0,.4); }
  #pa.on { box-shadow: 0 2px 6px rgba(0,0,0,.5), 0 0 26px rgba(255,80,60,.75), inset 0 2px 8px rgba(0,0,0,.4); }

  /* small controls: capsule and round icon buttons */
  .tbtn { z-index: 2; display: flex; align-items: center; justify-content: center; gap: calc(var(--s) * 6px); color: rgba(255,255,255,.9);
    font-size: calc(var(--s) * 11px); font-weight: 700; letter-spacing: 1.2px; text-shadow: 0 1px 2px rgba(0,0,0,.7);
    background: linear-gradient(rgba(255,255,255,.14), rgba(255,255,255,.05)); border: 1.5px solid rgba(255,255,255,.28);
    box-shadow: 0 4px 12px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.2); -webkit-backdrop-filter: blur(3px); backdrop-filter: blur(3px);
    transition: transform .08s; }
  .tbtn svg { width: calc(var(--s) * 16px); height: calc(var(--s) * 16px); }
  .tbtn.on { transform: scale(.92); background: rgba(255,255,255,.3); }
  #psel { height: calc(var(--s) * 38px); padding: 0 calc(var(--s) * 16px) 0 calc(var(--s) * 12px); border-radius: calc(var(--s) * 19px); }
  #psel.on { box-shadow: 0 0 18px rgba(120,200,255,.6); }
  #pstart, #pfull { width: calc(var(--s) * 42px); height: calc(var(--s) * 42px); border-radius: 50%; }
  #pfull { display: none; }
  body.can-full #pfull { display: flex; }
`;

export function attachTouch(input, canvas, onShow) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const pad = document.createElement('div'); pad.id = 'pad';
  pad.innerHTML = `<div id="stickzone"></div><div id="stick"><div class="chev" data-d="up" style="transform: translate(-50%,-50%) rotate(0deg) translateY(calc(var(--s) * -58px))"><svg viewBox="0 0 14 14"><path d="M2 10 L7 4 L12 10" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></div><div class="chev" data-d="right" style="transform: translate(-50%,-50%) rotate(90deg) translateY(calc(var(--s) * -58px))"><svg viewBox="0 0 14 14"><path d="M2 10 L7 4 L12 10" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></div><div class="chev" data-d="down" style="transform: translate(-50%,-50%) rotate(180deg) translateY(calc(var(--s) * -58px))"><svg viewBox="0 0 14 14"><path d="M2 10 L7 4 L12 10" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></div><div class="chev" data-d="left" style="transform: translate(-50%,-50%) rotate(270deg) translateY(calc(var(--s) * -58px))"><svg viewBox="0 0 14 14"><path d="M2 10 L7 4 L12 10" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></div><div id="knob"></div></div>
    <div id="ab"><div id="pb" class="pbtn">B</div><div id="pa" class="pbtn">A</div></div>
    <div id="psel" class="tbtn"><svg viewBox="0 0 16 16"><path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M12.6 1.2v3.6H9" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>SELECT</div>
    <div id="pstart" class="tbtn" aria-label="Pause (START)"><svg viewBox="0 0 16 16"><rect x="3.5" y="2.5" width="3" height="11" rx="1" fill="#fff"/><rect x="9.5" y="2.5" width="3" height="11" rx="1" fill="#fff"/></svg></div>
    <div id="pfull" class="tbtn" aria-label="Full screen"><svg viewBox="0 0 16 16"><path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></div>`;
  document.body.appendChild(pad);
  const $ = id => pad.querySelector('#' + id);

  const show = () => {
    if (document.body.classList.contains('touch')) return;
    document.documentElement.classList.add('touch'); document.body.classList.add('touch'); LABELS.mode = 'pad';
    if (document.fullscreenEnabled) document.body.classList.add('can-full');
    onShow?.();
  };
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
    held = dirs; for (const c of stick.querySelectorAll('.chev')) c.classList.toggle('lit', dirs.has(c.dataset.d));
  };
  const place = () => { stick.style.left = `${ox}px`; stick.style.top = `${oy}px`; };
  const aim = e => {
    const R = radius(), F = R * 1.35; let dx = e.clientX - ox, dy = e.clientY - oy, d = Math.hypot(dx, dy);
    if (d > F) { ox += dx * (1 - F / d); oy += dy * (1 - F / d); place(); dx = e.clientX - ox; dy = e.clientY - oy; d = F; }   // the base follows a thumb well past the rim
    const kd = Math.min(d, R * 0.62); knob.style.transform = d ? `translate(${dx / d * kd}px, ${dy / d * kd}px)` : '';
    // dead zone (a third of the ring, a little less once already pushing); straight directions get 60°, diagonals 30°,
    // and a direction already held keeps an extra 10° so the stick doesn't flicker on a boundary
    const dirs = new Set();
    if (d > R * (held.size ? 0.26 : 0.34)) {
      const a = Math.atan2(dy, dx) * 180 / Math.PI, near = (c, w) => Math.abs(((a - c + 540) % 360) - 180) < w;
      for (const [dir, c] of [['right', 0], ['down', 90], ['left', 180], ['up', -90]]) if (near(c, held.has(dir) ? 70 : 60)) dirs.add(dir);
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

  // no zooming: iPhone Safari ignores user-scalable=no, so a quick second tap would zoom the page in and the
  // controls (which swallow pinches) then left no way back out. Block double-tap and pinch zoom outright…
  const nozoom = e => { if (e.cancelable) e.preventDefault(); };
  let lastEnd = 0;
  document.addEventListener('touchend', e => {
    const now = e.timeStamp; if (now - lastEnd < 350 && e.cancelable) e.preventDefault(); lastEnd = now;
  }, { passive: false });
  document.addEventListener('touchmove', e => { if (e.touches.length > 1 || (e.scale && e.scale !== 1)) nozoom(e); }, { passive: false });
  for (const ev of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick']) document.addEventListener(ev, nozoom, { passive: false });
  // …and if the page is already zoomed (Safari even keeps it across a refresh), snap back to normal size:
  // rewriting the viewport tag makes Safari re-apply initial-scale=1.
  const meta = document.querySelector('meta[name=viewport]');
  const unzoom = () => {
    if (!meta || !window.visualViewport || visualViewport.scale <= 1.01) return;
    const c = meta.content;
    meta.content = 'width=device-width, initial-scale=1.0, minimum-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover';
    setTimeout(() => { meta.content = c; }, 60);
  };
  unzoom(); addEventListener('pageshow', unzoom); addEventListener('load', unzoom);
  window.visualViewport?.addEventListener('resize', () => setTimeout(unzoom, 120));

  // a phone or tablet: switch on now (last, once everything above is wired up)
  if (matchMedia?.('(pointer: coarse)').matches) show();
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
    hx = sl + Math.max(70 * s, vw * 0.22); hy = Math.min(mid, bot - 80 * s);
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
