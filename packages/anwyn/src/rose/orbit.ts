import { clamp } from "../internal/math";

/** The view: where dragging has turned it, its momentum after a drag, and a small lean toward the pointer. */
export function createOrbit() {
  return { turn: 0.15, tilt: 0.42, turnV: 0, tiltV: 0, leanX: 0, leanY: 0 };
}
export type Orbit = ReturnType<typeof createOrbit>;

/** Eases the lean toward tx, ty (each -1 to 1); `k` is the frame's length in 60ths of a second. */
export function lean(o: Orbit, tx: number, ty: number, k: number) {
  o.leanX += (tx * 0.35 - o.leanX) * 0.05 * k;
  o.leanY += (-ty * 0.12 - o.leanY) * 0.05 * k;
}

/** After a drag it keeps turning a little, then settles. */
export function coast(o: Orbit, k: number) {
  if (o.turnV || o.tiltV) {
    o.turn += o.turnV * k;
    o.tilt = clamp(o.tilt + o.tiltV * k, -0.35, 1.35);
    o.turnV *= 0.94 ** k;
    o.tiltV *= 0.94 ** k;
    if (Math.abs(o.turnV) + Math.abs(o.tiltV) < 1e-4) o.turnV = o.tiltV = 0;
  }
}

/** Turns it by a drag of dx, dy CSS pixels, which also becomes its momentum. */
export function turnBy(o: Orbit, dx: number, dy: number) {
  o.turnV = dx * 0.008;
  o.tiltV = dy * 0.006;
  o.turn += o.turnV;
  o.tilt = clamp(o.tilt + o.tiltV, -0.35, 1.35);
}

/** Drops its momentum. */
export function halt(o: Orbit) {
  o.turnV = o.tiltV = 0;
}
