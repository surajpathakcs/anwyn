/** How stiff the spring is, in 1/s. */
const STIFFNESS = 9;
/** Closer than this to the target, in percent, it has arrived. */
const NEAR = 0.05;

export interface Glide {
  x: number;
  /** Percent per second. */
  v: number;
}

/**
 * One step of a critically damped spring that only ever moves towards its target and never passes it,
 * even when the target jumps close while it's fast. Changes `glide` and returns true once it's there.
 */
export function glide(spring: Glide, target: number, dt: number): boolean {
  const gap = target - spring.x;
  // Faster than this it would pass the target; the wrong way, it would go back first.
  const most = STIFFNESS * gap;
  const v = gap >= 0 ? Math.min(Math.max(spring.v, 0), most) : Math.max(Math.min(spring.v, 0), most);
  const c = v - STIFFNESS * gap;
  const decay = Math.exp(-STIFFNESS * dt);
  spring.x = target + (c * dt - gap) * decay;
  spring.v = (v - STIFFNESS * c * dt) * decay;
  if (Math.abs(target - spring.x) >= NEAR) return false;
  spring.x = target;
  spring.v = 0;
  return true;
}

/** Where the short piece is while the value isn't known, `t` seconds in: its two ends, in percent. */
export function breathe(t: number): [from: number, to: number] {
  const middle = 50 - 34 * Math.cos(t * 1.7);
  const half = 8 + 6 * Math.sin(t * 1.7) ** 2;
  return [middle - half, middle + half];
}
