// Condition + regeneration controller. Pure simulation: no art, no audio, no input devices.
// Visual layers read `damage`, `regenActive`, `settleTimer` and map them to manifest rows/frames.
export class Condition {
  constructor(cfg) {
    this.cfg = cfg; // { regen, damage }
    this.damage = 0;            // 0 pristine .. 1 mangled (the single truth for art + handling)
    this.panels = { front: 0, rear: 0, left: 0, right: 0 };
    this.charge = 1;            // supernatural charge, shown on the radio dial
    this.unlocked = true;       // story gate (regeneration is unlocked in this proof)
    this.regenActive = false;
    this.burning = false;       // iconic burning state (story-driven); art reads it, sim never reads art
    this.settleTimer = 0;        // metal settles: last strain frame lingers after a heal
    this.lastFrame = this.rebuildFrame();
    this.events = [];
  }
  get stage() {
    const s = this.cfg.damage.stages;
    return this.damage >= s.mangled ? 'mangled' : this.damage >= s.damaged ? 'damaged' : this.damage >= s.light ? 'light' : 'pristine';
  }
  // 0..7 index into the 8 aligned rebuild frames (0 = mangled, 7 = pristine)
  rebuildFrame() { return Math.max(0, Math.min(7, Math.floor((1 - this.damage) * 7 + 1e-6))); }

  hit(panel, amount) {
    if (amount <= 0) return;
    const before = this.stage;
    this.panels[panel] = Math.min(1, (this.panels[panel] || 0) + amount * 1.6);
    this.damage = Math.min(1, this.damage + amount);
    if (this.regenActive) this.interrupt('impact');
    this.events.push({ type: 'hit', panel, amount });
    if (this.stage !== before) this.events.push({ type: 'stage', stage: this.stage });
  }
  set(damage) {
    this.damage = Math.max(0, Math.min(1, damage));
    for (const k in this.panels) this.panels[k] = this.damage;
    this.lastFrame = this.rebuildFrame();
  }
  canRegen(speed) {
    const r = this.cfg.regen;
    if (!this.unlocked) return { ok: false, why: 'locked' };
    if (this.damage <= 0.001) return { ok: false, why: 'pristine' };
    if (this.charge <= r.minCharge) return { ok: false, why: 'charge' };
    if (Math.abs(speed) > r.maxSpeed) return { ok: false, why: 'moving' };
    return { ok: true };
  }
  interrupt(why) {
    if (!this.regenActive) return;
    this.regenActive = false;
    this.settleTimer = this.cfg.regen.settleLinger;
    this.events.push({ type: 'regen_interrupt', why });
  }
  update(dt, holdMend, speed) {
    const r = this.cfg.regen;
    if (holdMend) {
      const can = this.canRegen(speed);
      if (can.ok) {
        if (!this.regenActive) { this.regenActive = true; this.events.push({ type: 'regen_start', frame: this.rebuildFrame() }); }
        const step = Math.min(this.damage, r.rate * dt);
        this.damage -= step;
        this.charge = Math.max(0, this.charge - r.cost * dt);
        for (const k in this.panels) this.panels[k] = Math.min(this.panels[k], this.damage * 1.2);
        if (this.damage <= 0.0005) {
          this.damage = 0;
          for (const k in this.panels) this.panels[k] = 0;
          this.regenActive = false; this.settleTimer = r.settleLinger;
          if (this.lastFrame !== 7) { this.events.push({ type: 'regen_frame', frame: 7 }); this.lastFrame = 7; }
          this.events.push({ type: 'regen_complete' });
        }
      } else {
        if (this.regenActive) this.interrupt(can.why);
        else if (!this._denied) { this.events.push({ type: 'regen_denied', why: can.why }); }
        this._denied = true;
      }
    } else {
      this._denied = false;
      if (this.regenActive) this.interrupt('released');
      this.charge = Math.min(1, this.charge + r.recharge * dt);
    }
    if (!this.regenActive && this.settleTimer > 0) this.settleTimer = Math.max(0, this.settleTimer - dt);
    const f = this.rebuildFrame();
    if (f !== this.lastFrame) { if (this.regenActive) this.events.push({ type: 'regen_frame', frame: f }); this.lastFrame = f; }
  }
  drain() { const e = this.events; this.events = []; return e; }

  // Overhead sheet row for current state (shared rule for game, inspector and tests).
  driveRow() {
    if (this.burning) return 10;     // scorched body; the fire itself is the christine_flames layer
    if (this.regenActive || this.settleTimer > 0) {
      const f = this.rebuildFrame();
      if (f <= 0) return 3;          // mangled row
      if (f >= 7) return this.settleTimer > 0 ? 9 : 0; // last strain frame, then pristine
      return 3 + f;                  // rebuild_1..6 -> rows 4..9
    }
    return { pristine: 0, light: 1, damaged: 2, mangled: 3 }[this.stage];
  }
  // Garage: { sheet, frame }
  garageFrame() {
    if (this.burning) return { sheet: 'christine_burning_side', frame: 0, anim: 'burn' };
    if (this.regenActive || this.settleTimer > 0) {
      const f = this.rebuildFrame();
      return { sheet: 'christine_regeneration', frame: f === 7 && this.settleTimer > 0 ? 6 : f };
    }
    return { sheet: 'christine_garage', frame: { pristine: 2, light: 3, damaged: 4, mangled: 5 }[this.stage] };
  }
}
