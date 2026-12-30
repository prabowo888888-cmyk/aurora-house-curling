// Sweeping input: rapid mouse strokes (or holding Space / the Sweep button)
// work the brush in front of the moving stone. Harder sweeping means less
// friction and a straighter line, exactly what the physics module reads.

export class Sweeper {
  constructor() {
    this.power = 0;        // 0..1, decays when the brush rests
    this.held = false;     // Space or button held down
    this.lastX = null;
    this.strokeDistance = 0;
  }

  pointerMoved(x) {
    if (this.lastX !== null) {
      const dx = Math.abs(x - this.lastX);
      this.strokeDistance += dx;
      // A full hard stroke across the sheet tops the meter up.
      this.power = Math.min(1, this.power + dx / 260);
    }
    this.lastX = x;
  }

  setHeld(held) {
    this.held = held;
    if (held) this.power = Math.min(1, this.power + 0.25);
  }

  // Called once per frame; returns the sweep strength for the physics step.
  update(dt) {
    if (this.held) this.power = Math.min(1, this.power + dt * 1.8);
    else this.power = Math.max(0, this.power - dt * 0.85);
    return this.power;
  }

  reset() {
    this.power = 0;
    this.lastX = null;
    this.strokeDistance = 0;
  }
}
