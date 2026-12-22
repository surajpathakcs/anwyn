/** How many pointer samples are kept. */
const RING = 6;

/** The last few pointer positions, and the velocity they add up to. */
export interface PointerTrail {
  /** Samples held, 0 to 6. */
  count: number;
  /** The velocity found by the last `measure`, px/s. */
  vx: number;
  vy: number;
  /** Forgets the samples (not the velocity). */
  clear(): void;
  /** Adds a position in px at `time` in milliseconds. */
  push(x: number, y: number, time: number): void;
  /** Sets vx and vy from the samples of the last 80ms. Both 0 if the pointer has rested for over 60ms. */
  measure(now: number): void;
}

/** A trail with its memory allocated once: nothing is allocated by `push` or `measure`. */
export function createPointerTrail(): PointerTrail {
  const ring = new Float64Array(RING * 3);
  let head = 0;
  const trail: PointerTrail = {
    count: 0,
    vx: 0,
    vy: 0,
    clear() {
      head = 0;
      trail.count = 0;
    },
    push(x, y, time) {
      const o = head * 3;
      ring[o] = x;
      ring[o + 1] = y;
      ring[o + 2] = time;
      head = (head + 1) % RING;
      if (trail.count < RING) trail.count++;
    },
    measure(now) {
      trail.vx = 0;
      trail.vy = 0;
      if (trail.count < 2) return;
      const newest = (head + RING - 1) % RING;
      const tN = ring[newest * 3 + 2];
      if (now - tN > 60) return;
      let oldest = newest;
      for (let k = 1; k < trail.count; k++) {
        const idx = (newest - k + RING) % RING;
        if (tN - ring[idx * 3 + 2] > 80) break;
        oldest = idx;
      }
      const span = tN - ring[oldest * 3 + 2];
      if (oldest === newest || span < 8) return;
      trail.vx = ((ring[newest * 3] - ring[oldest * 3]) / span) * 1000;
      trail.vy = ((ring[newest * 3 + 1] - ring[oldest * 3 + 1]) / span) * 1000;
    },
  };
  return trail;
}
