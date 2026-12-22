// Photos moving on their own: rising when held, and sliding after a throw.
import { createFixedStep } from "../internal/loop";
import { damp } from "../internal/math";
import { ensureMoved, fit, writeTransform, type Desk } from "./layout";
import { slide, type Body } from "./toss";

export interface Motion {
  /** Stops photo i and lifts it. */
  startHold(i: number): void;
  /** Lets photo i settle back down. */
  endHold(i: number): void;
  /** Sends photo i sliding with the velocity and spin already in its slot. */
  startSlide(i: number): void;
  /** Advances released photos by `dt` seconds. True while any was sliding. */
  stepSlides(dt: number): boolean;
  /** Eases every photo towards its lift. True while any is still on its way. */
  stepLift(dt: number): boolean;
}

export function createMotion(desk: Desk, wake: () => void): Motion {
  const { buttons, n, still, box } = desk;
  const { x, y, rot, vx, vy, spin, lift, liftT, sliding, gliding, dirty } = desk.bodies;
  const body: Body = { x: 0, y: 0, rot: 0, vx: 0, vy: 0, spin: 0 };
  const fixed = createFixedStep();

  function slideAll(step: number): void {
    for (let i = 0; i < n; i++) {
      if (!sliding[i]) continue;
      body.x = x[i];
      body.y = y[i];
      body.rot = rot[i];
      body.vx = vx[i];
      body.vy = vy[i];
      body.spin = spin[i];
      fit(desk, i, rot[i]);
      const moving = slide(body, box, step);
      x[i] = body.x;
      y[i] = body.y;
      rot[i] = body.rot;
      vx[i] = body.vx;
      vy[i] = body.vy;
      spin[i] = body.spin;
      dirty[i] = 1;
      if (!moving) sliding[i] = 0;
    }
  }

  return {
    startHold(i) {
      ensureMoved(desk, i);
      sliding[i] = 0;
      gliding[i] = 0;
      vx[i] = 0;
      vy[i] = 0;
      spin[i] = 0;
      buttons[i].setAttribute("data-anwyn-held", "");
      liftT[i] = 1;
      // Reduced motion: apply a change at once instead of through the loop.
      if (still) {
        lift[i] = 1;
        writeTransform(desk, i);
      } else wake();
    },
    endHold(i) {
      buttons[i].removeAttribute("data-anwyn-held");
      liftT[i] = 0;
      if (still) {
        lift[i] = 0;
        writeTransform(desk, i);
      } else wake();
    },
    startSlide(i) {
      sliding[i] = 1;
      fixed.reset();
      wake();
    },
    stepSlides(dt) {
      let anySliding = false;
      for (let i = 0; i < n; i++) if (sliding[i]) anySliding = true;
      if (anySliding) fixed.advance(dt, slideAll);
      return anySliding;
    },
    stepLift(dt) {
      let active = false;
      for (let i = 0; i < n; i++) {
        if (lift[i] === liftT[i]) continue;
        lift[i] = damp(lift[i], liftT[i], 18, dt);
        if (Math.abs(lift[i] - liftT[i]) < 0.002) lift[i] = liftT[i];
        else active = true;
        dirty[i] = 1;
      }
      return active;
    },
  };
}
