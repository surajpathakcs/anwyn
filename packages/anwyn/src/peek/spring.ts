// The little weight the picture has as it follows. Pure: no DOM.
import { LEAN, type Point } from "./place";

export interface Body extends Point {
  vx: number;
  vy: number;
}

// Just under critical damping: it arrives with a breath of overshoot.
const STIFFNESS = 170;
const DAMPING = 22;
/** The sideways speed, in px a second, at which it leans all the way. */
const FULL_LEAN_SPEED = 1400;

/** Moves the body towards a point for `dt` seconds. False once it rests there. */
export function follow(body: Body, to: Point, dt: number): boolean {
  // Short steps stay steady when frames are slow.
  const steps = Math.max(1, Math.ceil(dt * 120));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    body.vx += (STIFFNESS * (to.x - body.x) - DAMPING * body.vx) * h;
    body.vy += (STIFFNESS * (to.y - body.y) - DAMPING * body.vy) * h;
    body.x += body.vx * h;
    body.y += body.vy * h;
  }
  if (Math.hypot(to.x - body.x, to.y - body.y) > 0.3 || Math.hypot(body.vx, body.vy) > 4) return true;
  Object.assign(body, { x: to.x, y: to.y, vx: 0, vy: 0 });
  return false;
}

/** Degrees of lean for a sideways speed. */
export const leanFor = (vx: number): number => Math.max(-LEAN, Math.min(LEAN, (vx / FULL_LEAN_SPEED) * LEAN));
