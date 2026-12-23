// How the edge moves. Positions are in percent of the width, time in seconds. Pure: no DOM.

/** How stiff the spring is, per second. */
const STIFFNESS = 22;
/** How long a glide takes to lose most of its speed. */
const GLIDE = 0.3;
const HARDEST_STOP = 30;

export interface State {
  at: number;
  speed: number;
}

/** A critically damped spring towards `to`, solved exactly, so any frame rate gives the same path. */
export function spring({ at, speed }: State, to: number, dt: number): State {
  const off = at - to;
  const pull = speed + STIFFNESS * off;
  const fade = Math.exp(-STIFFNESS * dt);
  return { at: to + (off + pull * dt) * fade, speed: (speed - STIFFNESS * pull * dt) * fade };
}

export const resting = ({ at, speed }: State, to: number): boolean => Math.abs(at - to) < 0.05 && Math.abs(speed) < 0.5;

/**
 * Where a throw ends and how quickly it gets there, for `to + (at - to) * e^(-rate * t)`. It starts at
 * the speed of the hand; near an end it has less room, so it stops sooner. Null when the throw points
 * back the way the edge has to go anyway.
 */
export function coast(at: number, finger: number, speed: number): { to: number; rate: number } | null {
  const to = Math.min(100, Math.max(0, finger + speed * GLIDE));
  const room = to - at;
  if (room * speed <= 0) return null;
  return { to, rate: Math.min(HARDEST_STOP, Math.max(1 / GLIDE, speed / room)) };
}

/** The one showing move: a little further, back past the start, and home. Seconds and offsets. */
const SHOW = [
  [0, 0],
  [0.6, 8],
  [1.5, -8],
  [2.2, 0],
] as const;

/** Where the showing move is after `t` seconds; null when it's over. */
export function show(home: number, t: number): number | null {
  for (let i = 1; i < SHOW.length; i++) {
    const [end, to] = SHOW[i];
    if (t >= end) continue;
    const [start, from] = SHOW[i - 1];
    const eased = -(Math.cos((Math.PI * (t - start)) / (end - start)) - 1) / 2;
    return Math.min(100, Math.max(0, home + from + (to - from) * eased));
  }
  return null;
}
