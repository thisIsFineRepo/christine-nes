// Heavy late-'50s hardtop handling. Continuous heading; art picks the nearest of 16 authored poses.
// Inputs are abstract (throttle/brake/steer), never device-specific.
export class Vehicle {
  constructor(cfg, x = 0, y = 0, heading = 0) {
    this.cfg = cfg;
    this.x = x; this.y = y; this.a = heading; // radians, 0 = east, y down
    this.vx = 0; this.vy = 0;
    this.steerVis = 0;
  }
  get fwd() { return [Math.cos(this.a), Math.sin(this.a)]; }
  get speed() { const [fx, fy] = this.fwd; return this.vx * fx + this.vy * fy; }
  get lateral() { const [fx, fy] = this.fwd; return -this.vx * fy + this.vy * fx; }
  obb() { return { x: this.x, y: this.y, a: this.a, l: this.cfg.collider.length, w: this.cfg.collider.width }; }

  // input: { throttle 0..1, brake 0..1, steer -1..1, targetHeading? (direct mode) }
  // surface: { grip, drag }  damage: 0..1
  step(dt, input, surface, damage = 0) {
    const c = this.cfg;
    const [fx, fy] = this.fwd;
    let vF = this.vx * fx + this.vy * fy;
    let vR = -this.vx * fy + this.vy * fx;
    const maxF = c.maxSpeed * (1 - damage * 0.18);
    if (input.throttle > 0 && vF < maxF) vF += c.accel * input.throttle * dt * (vF < 0 ? 2.2 : 1);
    if (input.brake > 0) {
      if (vF > 4) vF = Math.max(0, vF - c.brake * input.brake * dt);
      else if (vF > -c.maxReverse) vF -= c.reverseAccel * input.brake * dt;
    }
    if (!input.throttle && !input.brake) vF -= Math.sign(vF) * Math.min(Math.abs(vF), c.rollingDrag * dt);
    vF -= vF * c.drag * surface.drag * dt;
    // lateral grip: low grip (snow) lets the long tail slide
    vR *= Math.exp(-c.grip * surface.grip * dt);
    // steering authority builds with speed, softens at speed, inverts in reverse
    let steer = input.steer;
    if (input.targetHeading != null) {
      let d = input.targetHeading - this.a;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      steer = Math.max(-1, Math.min(1, d * 3)) * (vF < -2 ? -1 : 1);
    }
    steer += damage > 0.4 ? c.damageSteerPull * (damage - 0.4) : 0;
    const authority = Math.min(1, Math.abs(vF) / c.turnAtLowSpeed) / (1 + Math.abs(vF) * c.turnFalloff);
    const turn = steer * c.turnRate * authority * Math.sign(vF || 1);
    this.a += turn * dt;
    this.steerVis += (steer - this.steerVis) * Math.min(1, dt * 10);
    const [nfx, nfy] = this.fwd;
    this.vx = nfx * vF - nfy * vR;
    this.vy = nfy * vF + nfx * vR;
    return { vF, vR };
  }
  headingIndex16() {
    // 0 = N, clockwise; screen angle a with 0 = east
    const deg = ((this.a * 180) / Math.PI + 90 + 360) % 360;
    return Math.round(deg / 22.5) % 16;
  }
}
