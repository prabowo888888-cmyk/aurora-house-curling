// Aiming input: drag back from the stone like a slingshot — the drag vector
// sets the line and the weight together, so the weight meter always matches
// the shot being played. Q/E (or the buttons) choose the turn.
import { SHEET, PHYSICS } from './config.js';

export class AimInput {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks; // { onAim(aim|null), onThrow(aim), onSweepMove(x) }
    this.dragging = false;
    this.spin = -1;
    this.aim = null;
    canvas.addEventListener('pointerdown', (e) => this.pointerDown(e));
    canvas.addEventListener('pointermove', (e) => this.pointerMove(e));
    canvas.addEventListener('pointerup', (e) => this.pointerUp(e));
    window.addEventListener('keydown', (e) => {
      if (e.key === 'q' || e.key === 'Q') this.setSpin(-1);
      if (e.key === 'e' || e.key === 'E') this.setSpin(1);
    });
  }

  setSpin(spin) {
    this.spin = spin;
    if (this.aim) { this.aim.spin = spin; this.callbacks.onAim(this.aim); }
    this.callbacks.onSpin?.(spin);
  }

  toCanvas(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (this.canvas.width / rect.width),
      y: (e.clientY - rect.top) * (this.canvas.height / rect.height),
    };
  }

  pointerDown(e) {
    if (!this.callbacks.canAim()) return;
    const p = this.toCanvas(e);
    if (Math.hypot(p.x - SHEET.hackX, p.y - SHEET.hackY) > 150) return;
    this.dragging = true;
    this.updateAim(p);
  }

  pointerMove(e) {
    const p = this.toCanvas(e);
    this.callbacks.onSweepMove?.(p.x);
    if (this.dragging) this.updateAim(p);
  }

  pointerUp(e) {
    if (!this.dragging) return;
    this.dragging = false;
    const aim = this.aim;
    this.aim = null;
    this.callbacks.onAim(null);
    if (aim && aim.speed > 90) this.callbacks.onThrow(aim);
  }

  updateAim(p) {
    // Dragging down/back from the hack throws up the sheet; drag length is weight.
    const dx = SHEET.hackX - p.x;
    const dy = p.y - SHEET.hackY;
    const drag = Math.hypot(dx, dy);
    const angle = Math.atan2(dx, Math.max(30, dy + 120));
    const speed = Math.min(PHYSICS.maxLaunch, drag * 1.55);
    this.aim = { angle, speed, spin: this.spin };
    this.callbacks.onAim(this.aim);
  }
}
