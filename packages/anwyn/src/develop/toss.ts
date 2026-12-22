/** Sliding friction, px/s squared. */
export const FRICTION = 1800;
/** Extra slowing proportional to speed, 1/s. */
export const DRAG = 1.2;
/** Spin friction, deg/s squared. */
export const SPIN_FRICTION = 240;
/** Extra spin slowing proportional to spin, 1/s. */
export const SPIN_DRAG = 3;
/** Fraction of speed kept off the table's edge. */
export const RESTITUTION = 0.35;
/** Fastest throw, px/s. */
export const MAX_THROW = 3000;
/** Fastest spin, deg/s. */
export const MAX_SPIN = 360;
/** How readily a dragged photo turns to let its grab point lead. */
export const SWING = 0.15;
/** Below this speed (px/s) and spin a photo is at rest. */
export const REST_SPEED = 4;
/** Below this spin (deg/s) and speed a photo is at rest. */
export const REST_SPIN = 3;
/** A photo's centre stays this fraction of its size inside the table. 0.5: the whole photo stays on it. */
export const KEEP_IN = 0.5;

/** A photo's motion. x, y: its centre in table px. rot: total tilt in degrees. */
export interface Body {
  x: number;
  y: number;
  rot: number;
  vx: number;
  vy: number;
  spin: number;
}

/** Where a photo's centre may be. */
export interface Bounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

/** Fills `out` with where the centre of a w by h photo may be on a table of tableW by tableH. */
export function boundsFor(tableW: number, tableH: number, w: number, h: number, out: Bounds): void {
  const mx = w * KEEP_IN;
  const my = h * KEEP_IN;
  out.minX = Math.min(mx, tableW / 2);
  out.maxX = Math.max(tableW - mx, tableW / 2);
  out.minY = Math.min(my, tableH / 2);
  out.maxY = Math.max(tableH - my, tableH / 2);
}

/**
 * How fast (deg/s) a photo dragged at a point turns. (rx, ry): grab point minus centre, screen axes.
 * (vx, vy): pointer velocity, px/s. A grab near the centre (inside `arm`) doesn't turn it.
 * Positive is clockwise on screen. The grab point turns to lead the motion, as paper does.
 */
export function swing(rx: number, ry: number, vx: number, vy: number, arm: number): number {
  const r2 = rx * rx + ry * ry;
  if (r2 < arm * arm) return 0;
  const w = ((SWING * (rx * vy - ry * vx)) / r2) * (180 / Math.PI);
  return w < -MAX_SPIN ? -MAX_SPIN : w > MAX_SPIN ? MAX_SPIN : w;
}

/** One fixed step (h seconds) of a released photo sliding on the table. Returns true while it still moves. */
export function slide(b: Body, box: Bounds, h: number): boolean {
  const s = Math.hypot(b.vx, b.vy);
  if (s > 0) {
    const k = Math.max(0, s - (FRICTION + DRAG * s) * h) / s;
    b.vx *= k;
    b.vy *= k;
  }
  const w = Math.abs(b.spin);
  if (w > 0) b.spin *= Math.max(0, w - (SPIN_FRICTION + SPIN_DRAG * w) * h) / w;
  b.x += b.vx * h;
  b.y += b.vy * h;
  b.rot += b.spin * h;
  if (b.x < box.minX) {
    b.x = box.minX;
    if (b.vx < 0) b.vx = -b.vx * RESTITUTION;
    b.spin *= 0.7;
  } else if (b.x > box.maxX) {
    b.x = box.maxX;
    if (b.vx > 0) b.vx = -b.vx * RESTITUTION;
    b.spin *= 0.7;
  }
  if (b.y < box.minY) {
    b.y = box.minY;
    if (b.vy < 0) b.vy = -b.vy * RESTITUTION;
    b.spin *= 0.7;
  } else if (b.y > box.maxY) {
    b.y = box.maxY;
    if (b.vy > 0) b.vy = -b.vy * RESTITUTION;
    b.spin *= 0.7;
  }
  if (Math.hypot(b.vx, b.vy) > REST_SPEED || Math.abs(b.spin) > REST_SPIN) return true;
  b.vx = 0;
  b.vy = 0;
  b.spin = 0;
  return false;
}

/** Clamps a throw to MAX_THROW, keeping its direction. */
export function clampThrow(b: Body): void {
  const s = Math.hypot(b.vx, b.vy);
  if (s > MAX_THROW) {
    b.vx *= MAX_THROW / s;
    b.vy *= MAX_THROW / s;
  }
}
