// On-screen controller for phones and tablets, plus click-to-confirm for a mouse.
// Shown the first time the page is touched (or straight away on a coarse-pointer device). It drives Input's
// virtual buttons, so every scene reads it exactly like a keyboard or gamepad.
//
// Layout (computed here, so it fits any phone or tablet in either orientation):
//   portrait:  the picture across the top, a controller deck below it, sized to the space that's left:
//              D-pad on the left, B and A on the right, SELECT and START between them
//   landscape: the picture in the middle, as tall as the screen; D-pad left, B/A right, SELECT over the
//              D-pad and START over the buttons
// The D-pad follows the thumb (8-way). B and A share one touch zone: a thumb on the gap between them presses both,
// and sliding from one to the other works. A tap on the picture itself counts as A.
import { LABELS } from '../engine/input.js';

const CSS = `
  body.touch { position: fixed; inset: 0; overscroll-behavior: none; touch-action: none;
    -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; }
  body.touch #keys { display: none; }
  body.touch #wrap { position: fixed; }
  #pad { display: none; }
  body.touch #pad { display: block; }
  #pad > * { position: fixed; touch-action: none; }
  #deck { pointer-events: none; background: linear-gradient(#17191f, #0d0e12); border-top: 2px solid #2a2e38; }
  #deck .badge { position: absolute; left: 0; right: 0; top: calc(var(--s) * 14px); text-align: center; color: #8e1d18;
    font: bold calc(var(--s) * 13px) monospace; letter-spacing: calc(var(--s) * 6px); text-shadow: 0 1px 0 #000; }
  #deck .badge i { display: block; font: calc(var(--s) * 8px) monospace; color: #3a4050; letter-spacing: 2px; font-style: normal; margin-top: 3px; }
  body.land #deck { display: none; }

  #dpad { width: calc(var(--s) * 156px); height: calc(var(--s) * 156px); }
  #dpad .arm { position: absolute; background: linear-gradient(#262a34, #1a1d24); border: 2px solid #3e4454; border-radius: calc(var(--s) * 7px); }
  #dpad .h { left: 4%; top: 34%; width: 92%; height: 32%; }
  #dpad .v { left: 34%; top: 4%; width: 32%; height: 92%; }
  #dpad .hub { position: absolute; left: 36%; top: 36%; width: 28%; height: 28%; border-radius: 50%; background: radial-gradient(#14161c 40%, #1f222a); }
  #dpad .tri { position: absolute; width: 0; height: 0; border: calc(var(--s) * 9px) solid transparent; opacity: .5; }
  #dpad .tu { left: calc(50% - var(--s) * 9px); top: 9%; border-bottom-color: #c8d0d4; }
  #dpad .td { left: calc(50% - var(--s) * 9px); bottom: 9%; border-top-color: #c8d0d4; }
  #dpad .tl { top: calc(50% - var(--s) * 9px); left: 9%; border-right-color: #c8d0d4; }
  #dpad .tr { top: calc(50% - var(--s) * 9px); right: 9%; border-left-color: #c8d0d4; }
  #dpad.on-up .tu, #dpad.on-down .td, #dpad.on-left .tl, #dpad.on-right .tr { opacity: 1; filter: drop-shadow(0 0 4px #fff8); }

  #ab { width: calc(var(--s) * 176px); height: calc(var(--s) * 120px); }
  .pbtn { position: absolute; width: calc(var(--s) * 70px); height: calc(var(--s) * 70px); border-radius: 50%;
    background: radial-gradient(circle at 40% 35%, #d23a2c, #a8281e 60%); border: 3px solid #5a1210; color: #f3e6d6;
    font: bold calc(var(--s) * 21px) monospace; display: grid; place-items: center; box-shadow: 0 calc(var(--s) * 5px) 0 #3a0c08; }
  .pbtn.on { transform: translateY(calc(var(--s) * 4px)); box-shadow: 0 1px 0 #3a0c08; background: #e8574a; }
  #pa { right: 0; top: 0; } #pb { left: 0; bottom: calc(var(--s) * 6px); }
  .pbtn small { position: absolute; bottom: calc(var(--s) * -17px); font: bold calc(var(--s) * 8px) monospace; color: #5a6070; letter-spacing: 1px; }

  .pill { width: calc(var(--s) * 84px); height: calc(var(--s) * 44px); display: grid; place-items: center; }
  .pill b { width: calc(var(--s) * 70px); height: calc(var(--s) * 24px); border-radius: calc(var(--s) * 12px); background: #2a2e38;
    border: 2px solid #4a5060; color: #b4c0c3; font: bold calc(var(--s) * 10px) monospace; display: grid; place-items: center;
    letter-spacing: 1px; transform: rotate(-20deg); }
  .pill.on b { background: #5a6070; color: #fff; }
  #pfull { width: 40px; height: 40px; display: none; place-items: center; color: #4a5060; font: 20px monospace; }
  body.can-full #pfull { display: grid; }
`;

export function attachTouch(input, canvas, onShow) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const pad = document.createElement('div'); pad.id = 'pad';
  pad.innerHTML = `<div id="deck"><div class="badge">CHRISTINE<i>ROCKBRIDGE, 1978</i></div></div>
    <div id="dpad"><div class="arm h"></div><div class="arm v"></div><div class="hub"></div>
      <div class="tri tu"></div><div class="tri td"></div><div class="tri tl"></div><div class="tri tr"></div></div>
    <div id="ab"><div id="pb" class="pbtn">B<small>BACK</small></div><div id="pa" class="pbtn">A<small>GO</small></div></div>
    <div id="psel" class="pill"><b>SELECT</b></div><div id="pstart" class="pill"><b>START</b></div>
    <div id="pfull" title="Full screen">⛶</div>`;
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
  const press = (b, on) => { if (on) { input.vpress(b); if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(8); } else input.vrelease(b); };

  // SELECT and START: held while a finger is on them
  for (const [id, b] of [['psel', 'select'], ['pstart', 'start']]) {
    const el = $(id);
    const down = e => { e.preventDefault(); capture(el, e); el.classList.add('on'); press(b, true); };
    const up = e => { e.preventDefault(); el.classList.remove('on'); press(b, false); };
    el.addEventListener('pointerdown', down); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
  }

  // B and A: one zone, every finger on it tracked; a finger between the two presses both
  const ab = $('ab'), btn = { a: $('pa'), b: $('pb') }, fingers = new Map(); let abHeld = new Set();
  const centre = (el, e) => { const r = el.getBoundingClientRect(); return [Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)), r.width]; };
  const abUpdate = () => {
    const now = new Set(); for (const s of fingers.values()) for (const b of s) now.add(b);
    for (const b of abHeld) if (!now.has(b)) press(b, false);
    for (const b of now) if (!abHeld.has(b)) press(b, true);
    abHeld = now; for (const k of ['a', 'b']) btn[k].classList.toggle('on', now.has(k));
  };
  const abAim = e => {
    const [da, w] = centre(btn.a, e), [db] = centre(btn.b, e), hit = new Set();
    if (da < w * 0.62) hit.add('a'); if (db < w * 0.62) hit.add('b');
    if (!hit.size && da < w * 1.05 && db < w * 1.05 && Math.abs(da - db) < w * 0.4) { hit.add('a'); hit.add('b'); }   // on the gap: both
    if (!hit.size) hit.add(da < db ? 'a' : 'b');   // anywhere else in the zone: the nearer button
    fingers.set(e.pointerId, hit); abUpdate();
  };
  ab.addEventListener('pointerdown', e => { e.preventDefault(); capture(ab, e); abAim(e); });
  ab.addEventListener('pointermove', e => { if (fingers.has(e.pointerId)) abAim(e); });
  const abEnd = e => { if (fingers.delete(e.pointerId)) abUpdate(); };
  ab.addEventListener('pointerup', abEnd); ab.addEventListener('pointercancel', abEnd); ab.addEventListener('lostpointercapture', abEnd);

  // D-pad: direction from the pad's centre, 8-way, follows the thumb (even past the pad's edge)
  const dp = $('dpad'); let held = new Set(), active = null;
  const set = dirs => {
    for (const d of held) if (!dirs.has(d)) press(d, false);
    for (const d of dirs) if (!held.has(d)) press(d, true);
    held = dirs; dp.className = [...dirs].map(d => 'on-' + d).join(' ');
  };
  const aim = e => {
    const r = dp.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), dirs = new Set();
    if (Math.hypot(dx, dy) > r.width * 0.09) {
      const a = Math.atan2(dy, dx) * 180 / Math.PI;      // -180..180, 0 = right, 90 = down
      if (a > -67.5 && a < 67.5) dirs.add('right'); if (a > 112.5 || a < -112.5) dirs.add('left');
      if (a > 22.5 && a < 157.5) dirs.add('down'); if (a < -22.5 && a > -157.5) dirs.add('up');
    }
    set(dirs);
  };
  dp.addEventListener('pointerdown', e => { e.preventDefault(); active = e.pointerId; capture(dp, e); aim(e); });
  dp.addEventListener('pointermove', e => { if (e.pointerId === active) aim(e); });
  const end = e => { if (e.pointerId !== active) return; active = null; set(new Set()); };
  dp.addEventListener('pointerup', end); dp.addEventListener('pointercancel', end); dp.addEventListener('lostpointercapture', end);

  // leaving the page (a call, the app switcher) lets go of everything, so nothing stays held
  const releaseAll = () => {
    active = null; set(new Set()); fingers.clear(); abUpdate();
    for (const b of ['select', 'start']) input.vrelease(b); pad.querySelectorAll('.on').forEach(el => el.classList.remove('on'));
  };
  addEventListener('blur', releaseAll); document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });

  // full screen where the browser allows it (Android); on iPhone, "Add to Home Screen" gives the same
  $('pfull').addEventListener('pointerup', e => {
    e.preventDefault();
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
  });

  // the picture itself: a click or tap is A
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', e => { e.preventDefault(); input.vtap('a'); });
}

// Where everything goes for the current window. Returns the picture's scale and position in CSS pixels.
// Scaling snaps to whole device pixels where it can, so the pixel art stays even.
export function layoutTouch(W, H) {
  const vw = innerWidth, vh = innerHeight, land = vw > vh;
  // the notch and the home bar: read from a probe padded by the safe-area insets
  let probe = document.getElementById('safe-probe');
  if (!probe) { probe = document.createElement('div'); probe.id = 'safe-probe';
    probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
    document.body.appendChild(probe); }
  const ps = getComputedStyle(probe), st = parseFloat(ps.paddingTop) || 0, sb = parseFloat(ps.paddingBottom) || 0, sl = parseFloat(ps.paddingLeft) || 0, sr = parseFloat(ps.paddingRight) || 0;
  const dpr = devicePixelRatio || 1;
  // snap to whole device pixels only when that costs little size; otherwise keep the full size
  const snap = k => { const d = Math.floor(k * dpr); return d >= 2 && d / (k * dpr) >= 0.88 ? d / dpr : k; };
  const el = id => document.getElementById(id);
  const put = (id, x, y) => { const e = el(id); e.style.left = `${Math.round(x)}px`; e.style.top = `${Math.round(y)}px`; };
  const size = id => { const r = el(id).getBoundingClientRect(); return [r.width, r.height]; };
  document.body.classList.toggle('land', land);
  let k, x, y, s;
  if (!land) {
    // the picture as wide as the phone, unless that leaves too little room for thumbs
    k = snap(Math.min((vw - 4) / W, (vh - st - sb - 290) / H)); x = (vw - W * k) / 2; y = st + 6;
    const top = y + H * k + 6, deckH = vh - top;
    s = Math.max(0.72, Math.min(1.3, vw / 400, (deckH - sb) / 300));
    document.documentElement.style.setProperty('--s', s);
    Object.assign(el('deck').style, { left: '0px', top: `${top}px`, width: `${vw}px`, height: `${deckH}px` });
    // the controls sit in the lower part of the deck, where thumbs rest
    const [dw, dh] = size('dpad'), [aw, ah] = size('ab'), [pw, ph] = size('psel');
    const m = Math.max(10, vw * 0.04);
    const cy = Math.min(vh - sb - ph - dh / 2 - 20 * s, top + Math.max(dh / 2 + 44 * s, (deckH - sb) * 0.52));
    const py = Math.min(vh - sb - ph - 4, cy + dh / 2 + 10 * s);
    put('dpad', m + sl, cy - dh / 2);
    put('ab', vw - m - sr - aw, cy - ah / 2 - 8 * s);
    put('psel', vw / 2 - pw - 2, py); put('pstart', vw / 2 + 2, py);
    put('pfull', vw - 46 - sr, top + 6);
  } else {
    // the picture as tall as the screen, leaving each side room for a hand
    s = Math.max(0.68, Math.min(1.15, vh / 400));
    document.documentElement.style.setProperty('--s', s);
    const [dw, dh] = size('dpad'), [aw, ah] = size('ab'), [pw, ph] = size('psel');
    const side = Math.max(dw, aw) + 24;
    k = snap(Math.min((vh - st - sb - 4) / H, (vw - sl - sr - side * 2) / W)); x = (vw - W * k) / 2; y = (vh - H * k) / 2;
    const lc = sl + (x - sl) / 2, rc = vw - sr - (vw - sr - x - W * k) / 2, cy = vh * 0.62;
    put('dpad', lc - dw / 2, cy - dh / 2);
    put('ab', rc - aw / 2, cy - ah / 2);
    const py = Math.max(st + 6, cy - dh / 2 - ph - 14 * s);
    put('psel', lc - pw / 2, py); put('pstart', rc - pw / 2, py);
    put('pfull', vw - 46 - sr, st + 4);
  }
  return { k, x, y };
}
