// Where the rail rests and how it gets there. Pure: no DOM.
// Positions are px scrolled from the start, one per slide, in order.

/** How far a thrown rail would carry, in seconds of its speed. */
const CARRY = 0.18;
/** Faster than this (px/s), letting go always moves on at least one slide. */
const FLICK = 300;
/** The spring's stiffness (1/s). Critically damped. */
const STIFFNESS = 14;

/** The slide resting nearest to `at`. */
export function nearest(points: readonly number[], at: number): number {
  let best = 0;
  for (let i = 1; i < points.length; i++) if (Math.abs(points[i] - at) < Math.abs(points[best] - at)) best = i;
  return best;
}

/** The slide to settle on when let go at `at`, going at `speed` px/s. */
export function landing(points: readonly number[], at: number, speed: number): number {
  const to = nearest(points, at + speed * CARRY);
  if (speed > FLICK && points[to] <= at) {
    const on = points.findIndex((point) => point > at);
    return on < 0 ? points.length - 1 : on;
  }
  if (speed < -FLICK && points[to] >= at) {
    let back = points.length - 1;
    while (back > 0 && points[back] >= at) back--;
    return back;
  }
  return to;
}

/** `at` as a slide number with a fraction: 1.5 is half way from the second slide to the third. */
export function between(points: readonly number[], at: number): number {
  const last = points.length - 1;
  if (last < 1 || at <= points[0]) return 0;
  for (let i = 0; i < last; i++) {
    if (at < points[i + 1]) return i + (at - points[i]) / (points[i + 1] - points[i]);
  }
  return last;
}

/** How many places the rail can rest: slides past the far end share the last one. */
export function stops(points: readonly number[], end: number): number {
  const first = points.findIndex((point) => point >= end - 1);
  return first < 0 ? points.length : first + 1;
}

export interface Glide {
  at: number;
  speed: number;
}

/** Moves a glide on by `dt` seconds toward `to`, in place. True once it has arrived. */
export function glide(state: Glide, to: number, dt: number): boolean {
  const away = state.at - to;
  const fade = Math.exp(-STIFFNESS * dt);
  const pull = (state.speed + STIFFNESS * away) * dt;
  state.speed = (state.speed - STIFFNESS * pull) * fade;
  state.at = to + (away + pull) * fade;
  if (Math.abs(state.at - to) >= 0.5 || Math.abs(state.speed) >= 8) return false;
  state.at = to;
  state.speed = 0;
  return true;
}
