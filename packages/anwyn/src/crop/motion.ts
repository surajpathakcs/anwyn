// How the photo moves on its own: gliding, springing back and the house curve. Pure: no DOM.

/** Time constant of a glide (s). */
const GLIDE = 0.325;
/** Stiffness of the spring past an edge, critically damped (1/s). */
const SPRING = 14;

export interface Axis {
  at: number;
  speed: number;
}

/** One axis, `dt` seconds on. `limit` is how far it may rest from the middle, each way. */
export function glide({ at, speed }: Axis, limit: number, dt: number): Axis {
  const edge = Math.min(limit, Math.max(-limit, at));
  const past = at - edge;
  if (past === 0) {
    const left = Math.exp(-dt / GLIDE);
    const next = { at: at + speed * GLIDE * (1 - left), speed: speed * left };
    return Math.abs(next.speed) < 5 && Math.abs(next.at) <= limit ? { at: next.at, speed: 0 } : next;
  }
  const pull = speed + SPRING * past;
  const decay = Math.exp(-SPRING * dt);
  const d = (past + pull * dt) * decay;
  const v = (speed - SPRING * pull * dt) * decay;
  // It arrives and stays: no bounce.
  if (d * past <= 0 || (Math.abs(d) < 0.5 && Math.abs(v) < 5)) return { at: edge, speed: 0 };
  return { at: edge + d, speed: v };
}

/** cubic-bezier(0.2, 0.9, 0.2, 1) at a moment from 0 to 1. */
export function ease(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const along = (s: number, a: number, b: number): number =>
    3 * (1 - s) * (1 - s) * s * a + 3 * (1 - s) * s * s * b + s * s * s;
  let low = 0;
  let high = 1;
  for (let i = 0; i < 24; i++) {
    const middle = (low + high) / 2;
    if (along(middle, 0.2, 0.2) < t) low = middle;
    else high = middle;
  }
  return along(low, 0.9, 1);
}
