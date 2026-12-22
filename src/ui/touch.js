// On-screen controller for phones and tablets, plus click-to-confirm for a mouse.
// Shown the first time the page is touched (or straight away on a coarse-pointer device). It drives Input's
// virtual buttons, so every scene reads it exactly like a keyboard or gamepad.
//   left:   an 8-way D-pad (slide your thumb; it follows)
//   right:  B and A, NES order
//   middle: SELECT and START
// A click or tap on the game picture itself counts as A.

const CSS = `
  #pad { position: fixed; inset: auto 0 0 0; height: 0; display: none; pointer-events: none; z-index: 5; }
  body.touch #pad { display: block; }
  body.touch #keys { display: none; }
  #pad > * { pointer-events: auto; position: fixed; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
  #dpad { left: max(18px, env(safe-area-inset-left)); bottom: max(22px, env(safe-area-inset-bottom)); width: 138px; height: 138px; }
  #dpad .arm { position: absolute; background: #1b1e26; border: 2px solid #3a4050; }
  #dpad .h { left: 0; top: 46px; width: 134px; height: 42px; border-radius: 6px; }
  #dpad .v { left: 46px; top: 0; width: 42px; height: 134px; border-radius: 6px; }
  #dpad .hub { position: absolute; left: 52px; top: 52px; width: 34px; height: 34px; background: #1b1e26; border-radius: 50%; }
  #dpad .tri { position: absolute; width: 0; height: 0; border: 9px solid transparent; opacity: .55; }
  #dpad .tu { left: 60px; top: 6px; border-bottom-color: #b4c0c3; } #dpad .td { left: 60px; bottom: 6px; border-top-color: #b4c0c3; }
  #dpad .tl { left: 6px; top: 60px; border-right-color: #b4c0c3; } #dpad .tr { right: 6px; top: 60px; border-left-color: #b4c0c3; }
  #dpad.on-up .tu, #dpad.on-down .td, #dpad.on-left .tl, #dpad.on-right .tr { opacity: 1; border-width: 10px; }
  .pbtn { width: 66px; height: 66px; border-radius: 50%; background: #a8281e; border: 3px solid #5a1210; color: #f3e6d6;
          font: bold 20px monospace; display: grid; place-items: center; box-shadow: 0 4px 0 #3a0c08; }
  .pbtn.on { transform: translateY(3px); box-shadow: 0 1px 0 #3a0c08; background: #e35042; }
  #pa { right: max(18px, env(safe-area-inset-right)); bottom: max(54px, env(safe-area-inset-bottom)); }
  #pb { right: calc(max(18px, env(safe-area-inset-right)) + 82px); bottom: max(26px, env(safe-area-inset-bottom)); }
  .pill { bottom: calc(max(22px, env(safe-area-inset-bottom)) + 160px); width: 64px; height: 24px; border-radius: 12px; background: #2a2e38; border: 2px solid #4a5060;
          color: #b4c0c3; font: bold 10px monospace; display: grid; place-items: center; letter-spacing: 1px; }
  .pill.on { background: #4a5060; }
  #psel { left: calc(50% - 74px); } #pstart { left: calc(50% + 10px); }
  @media (orientation: landscape) { .pill { bottom: max(18px, env(safe-area-inset-bottom)); } }
`;

export function attachTouch(input, canvas, onShow) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const pad = document.createElement('div'); pad.id = 'pad';
  pad.innerHTML = `<div id="dpad"><div class="arm h"></div><div class="arm v"></div><div class="hub"></div>
      <div class="tri tu"></div><div class="tri td"></div><div class="tri tl"></div><div class="tri tr"></div></div>
    <div id="pb" class="pbtn">B</div><div id="pa" class="pbtn">A</div>
    <div id="psel" class="pill">SELECT</div><div id="pstart" class="pill">START</div>`;
  document.body.appendChild(pad);

  const show = () => { if (document.body.classList.contains('touch')) return; document.body.classList.add('touch'); onShow?.(); };
  if (matchMedia?.('(pointer: coarse)').matches) show();
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') show(); }, true);

  // buttons: held while a finger is on them
  for (const [id, b] of [['pa', 'a'], ['pb', 'b'], ['psel', 'select'], ['pstart', 'start']]) {
    const el = pad.querySelector('#' + id);
    const down = e => { e.preventDefault(); el.setPointerCapture?.(e.pointerId); el.classList.add('on'); input.vpress(b); navigator.vibrate?.(8); };
    const up = e => { e.preventDefault(); el.classList.remove('on'); input.vrelease(b); };
    el.addEventListener('pointerdown', down); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
  }

  // D-pad: direction from the pad's centre, 8-way, follows the thumb
  const dp = pad.querySelector('#dpad'); let held = new Set(), active = null;
  const set = dirs => {
    for (const d of held) if (!dirs.has(d)) input.vrelease(d);
    for (const d of dirs) if (!held.has(d)) input.vpress(d);
    held = dirs; dp.className = [...dirs].map(d => 'on-' + d).join(' ');
  };
  const aim = e => {
    const r = dp.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), dirs = new Set();
    if (Math.hypot(dx, dy) > 12) {
      const a = Math.atan2(dy, dx) * 180 / Math.PI;      // -180..180, 0 = right, 90 = down
      if (a > -67.5 && a < 67.5) dirs.add('right'); if (a > 112.5 || a < -112.5) dirs.add('left');
      if (a > 22.5 && a < 157.5) dirs.add('down'); if (a < -22.5 && a > -157.5) dirs.add('up');
    }
    set(dirs);
  };
  dp.addEventListener('pointerdown', e => { e.preventDefault(); active = e.pointerId; dp.setPointerCapture?.(e.pointerId); aim(e); });
  dp.addEventListener('pointermove', e => { if (e.pointerId === active) aim(e); });
  const end = e => { if (e.pointerId !== active) return; active = null; set(new Set()); };
  dp.addEventListener('pointerup', end); dp.addEventListener('pointercancel', end); dp.addEventListener('lostpointercapture', end);

  // the picture itself: a click or tap is A
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', e => { e.preventDefault(); input.vtap('a'); });
}
