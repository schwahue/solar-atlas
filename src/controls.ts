import { MathUtils } from "three";
import { equatorTilt } from "./orbits.ts";

type Pointer = Pick<PointerEvent, "pointerId" | "clientX" | "clientY" | "timeStamp" | "type">;
type Drag = {
  pointerId: number;
  x: number;
  y: number;
  time: number;
  radiansPerPixel: number;
  anthemId: number;
};

function withinTap(drag: Drag, e: Pointer) {
  return drag.anthemId !== 0 && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) <= 8;
}

export class GlobeControls {
  longitude = 0;
  tilt = 0;
  northPoleTilt = Math.PI;
  private drag: Drag | null = null;
  private spinSpeed = 0;
  private tiltSpeed = 0;
  private holdTime = 0;
  private returnPace = 0;
  private returnToEquator = false;

  get dragging() {
    return this.drag !== null;
  }

  begin(e: Pointer, radiansPerPixel: number, anthemId: number) {
    this.drag = {
      pointerId: e.pointerId, x: e.clientX, y: e.clientY,
      time: e.timeStamp, radiansPerPixel, anthemId,
    };
    this.spinSpeed = this.tiltSpeed = 0;
  }

  move(e: Pointer, height: number) {
    const drag = this.drag;
    if (!drag || drag.pointerId !== e.pointerId || withinTap(drag, e)) return;
    drag.anthemId = 0;
    const dx = (e.clientX - drag.x) * drag.radiansPerPixel;
    const seconds = (e.timeStamp - drag.time) / 1000;
    if (seconds > 0) {
      this.spinSpeed = MathUtils.damp(this.spinSpeed, MathUtils.clamp(dx / seconds, -2, 2), 18, seconds);
    }
    this.turn(dx, ((e.clientY - drag.y) / height) * Math.PI);
    drag.time = e.timeStamp;
    drag.x = e.clientX;
    drag.y = e.clientY;
  }

  release(e: Pointer) {
    const drag = this.drag;
    if (!drag || drag.pointerId !== e.pointerId) return 0;
    this.drag = null;
    if (e.type !== "pointerup") {
      this.spinSpeed = 0;
      return 0;
    }
    this.spinSpeed *= Math.exp(-Math.max(0, e.timeStamp - drag.time) / 80);
    return withinTap(drag, e) ? drag.anthemId : 0;
  }

  nudge(dx: number, dy: number, fine = false) {
    this.spinSpeed = this.tiltSpeed = 0;
    const step = fine ? 0.005 : 0.1;
    this.turn(dx * step, dy * step);
  }

  private turn(dx: number, dy: number) {
    this.longitude += dx;
    if (dy) {
      this.tilt += dy;
      this.clampTilt();
      this.returnToEquator = true;
      this.holdTime = 3;
      this.returnPace = 0;
    }
  }

  private clampTilt() {
    this.tilt = MathUtils.clamp(this.tilt, this.northPoleTilt - Math.PI, this.northPoleTilt);
  }

  advance(dt: number, held: boolean) {
    this.clampTilt(); // Zoom can move the pole limits even during a hold.
    if (held) return;
    const coast = Math.exp(-5 * dt);
    this.longitude += this.spinSpeed * (1 - coast) / 5;
    this.spinSpeed *= coast;
    if (!this.returnToEquator) return;

    // Ease the spring clock up to speed after the three-second hold.
    const springDt = Math.max(0, dt - this.holdTime);
    this.holdTime = Math.max(0, this.holdTime - dt);
    const springRate = 1.5, rampSeconds = 0.6;
    const paceGain = (1 - this.returnPace) * -Math.expm1(-springDt / rampSeconds);
    const phase = springRate * (springDt - rampSeconds * paceGain);
    this.returnPace += paceGain;
    const decay = Math.exp(-phase);
    const cos = Math.cos(phase), sin = Math.sin(phase);
    const target = equatorTilt(this.northPoleTilt);
    const offset = this.tilt - target;
    this.tilt = target + decay * (offset * cos + (offset + this.tiltSpeed / springRate) * sin);
    this.tiltSpeed = decay * (this.tiltSpeed * cos - (2 * springRate * offset + this.tiltSpeed) * sin);
  }
}
