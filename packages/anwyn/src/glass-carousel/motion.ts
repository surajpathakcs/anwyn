// How the strip moves: always drawn towards a goal, without a bounce. Pure: no DOM.
import { clamp } from "../internal/math";

/** How hard it is drawn to its goal (1/s), critically damped: by the hand, by a trackpad, and when it's left alone. */
export const HAND = 26;
export const WHEEL = 13;
export const SETTLE = 5.4;

/** How far a throw carries, in seconds of its speed. More than 1 / SETTLE, or it would run past its goal. */
const CARRY = 0.26;
/** No throw is faster (px/s). */
export const FASTEST = 4200;

export interface Motion {
  at: number;
  /** In units a second. */
  speed: number;
}

/** Where a strip let go at `at` would come to rest. */
export const carried = (at: number, speed: number): number => at + clamp(speed, -FASTEST, FASTEST) * CARRY;

/** Moves it on by `dt` seconds, in place. True once it's within `close` of its goal and at rest. */
export function draw(motion: Motion, to: number, pull: number, dt: number, close: number): boolean {
  const away = motion.at - to;
  const fade = Math.exp(-pull * dt);
  const push = (motion.speed + pull * away) * dt;
  motion.speed = (motion.speed - pull * push) * fade;
  motion.at = to + (away + push) * fade;
  if (Math.abs(motion.at - to) >= close || Math.abs(motion.speed) >= close * 20) return false;
  motion.at = to;
  motion.speed = 0;
  return true;
}
