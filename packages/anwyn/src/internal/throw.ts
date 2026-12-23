// Letting go of something that was dragged: how fast it was going, and whether it carries on. Pure: no DOM.

/** The speed is taken over this long before letting go (ms). A hand that stopped first isn't throwing. */
const RECENT = 80;

export interface Trail {
  /** Notes how far it had been dragged at a moment (ms). */
  add: (at: number, by: number) => void;
  /** Its speed if it's let go at that moment, in px/s. */
  speed: (at: number) => number;
}

export function createTrail(start: number): Trail {
  let points = [{ at: start, by: 0 }];
  return {
    add(at, by) {
      const recent = points.filter((point) => at - point.at < RECENT);
      // On a slow machine a flick can arrive as one late move: measure it from the point before.
      points = [...(recent.length > 0 ? recent : points.slice(-1)), { at, by }];
    },
    speed(at) {
      const first = points[0];
      const last = points[points.length - 1];
      if (last.at === first.at || at - last.at >= RECENT) return 0;
      return ((last.by - first.by) / (last.at - first.at)) * 1000;
    },
  };
}

/** Whether something `size` px long, let go `by` px out at `speed` px/s, carries on out. */
export const leaves = (by: number, speed: number, size: number): boolean => by > 0 && by + speed * 0.18 > size * 0.45;
