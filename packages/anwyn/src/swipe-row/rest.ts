// The sums of a swipe: which way it's going, how far it follows, and where it comes to rest. Pure: no DOM.
// Distances are positive towards the end of the line, which uncovers the actions at the start.

export type Side = "start" | "end";

/** How far a pointer goes before its direction is decided, in px. */
const DECIDE = 6;
/** The share of the row's width past which letting go does the outermost action. */
const FULL = 0.55;
/** A hand faster than this is throwing (px/s). */
const THROWN = 450;

export function axis(dx: number, dy: number): "x" | "y" | null {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < DECIDE) return null;
  return Math.abs(dx) > Math.abs(dy) ? "x" : "y";
}

/** The little that something gives when pulled past its end: never more than `most`. */
export const give = (over: number, most: number): number => (over * 0.55 * most) / (most + over * 0.55);

/** Where the row is drawn for a finger that has taken it `raw` px, towards a side whose actions are `total` wide. */
export function follow(raw: number, total: number, full: boolean): number {
  const far = Math.abs(raw);
  const sign = Math.sign(raw);
  if (total === 0) return sign * give(far, 24);
  return full || far <= total ? raw : sign * (total + give(far - total, 64));
}

/** How far out a full swipe begins: past the actions themselves, however wide they are. */
export const fullAt = (width: number, total: number): number =>
  Math.max(width * FULL, Math.min(total + 24, width * 0.8));

/** Each action's part of `reveal` px, outermost first: each widens in turn, and once all are out they share. */
export function shares(reveal: number, sizes: readonly number[]): number[] {
  let before = 0;
  return sizes.map((size) => {
    const part = Math.min(size, Math.max(0, reveal - before));
    before += size;
    return part;
  });
}

export interface Release {
  /** Where the row is, in px. */
  x: number;
  /** The finger's speed in px/s. */
  speed: number;
  /** The row's width in px. */
  width: number;
  /** The width of all the actions on the side that shows, in px. */
  total: number;
  /** Whether letting go far out may do the outermost action. */
  full: boolean;
}

/** What a row does when it's let go. A throw opens or closes it, but never does an action. */
export function rest({ x, speed, width, total, full }: Release): "closed" | "open" | "full" {
  const reveal = Math.abs(x);
  const outward = speed * Math.sign(x);
  if (total === 0 || reveal === 0 || outward < -THROWN) return "closed";
  if (full && reveal >= fullAt(width, total)) return "full";
  return outward > THROWN || reveal > total / 2 ? "open" : "closed";
}

export interface Motion {
  x: number;
  speed: number;
}

/** One step of a spring that settles with hardly a bounce. `dt` is in seconds. */
export function spring({ x, speed }: Motion, to: number, dt: number): Motion {
  let at = x;
  let velocity = speed;
  // In small steps, so that a slow frame can't throw it off.
  for (let left = dt; left > 0; left -= 1 / 240) {
    const step = Math.min(left, 1 / 240);
    velocity += ((to - at) * 420 - velocity * 37) * step;
    at += velocity * step;
  }
  return Math.abs(to - at) < 0.3 && Math.abs(velocity) < 8 ? { x: to, speed: 0 } : { x: at, speed: velocity };
}
