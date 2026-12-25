// How a thread with a little weight moves. It is where it would hang at rest, plus a few waves that die out: when its
// ends move, the rest of it stays behind for a moment, and swings after them. At rest there is nothing left to add, so
// it hangs exactly as it was first drawn. Pure.
import type { Line } from "./geometry";

const WAVES = 5;
/** The part of the thread's own swing that is lost in a second, for the slowest wave. */
const LOSS = 2.1;
const STEP = 1 / 120;

export interface Sway {
  /** The ends moved by this much, and it hangs this much lower than before. */
  shift(ax: number, ay: number, bx: number, by: number, lower: number, far: number): void;
  /** Something brushed past it at `s`, 0 to 1 along it, this fast (px a second). */
  brush(s: number, vx: number, vy: number): void;
  /** Lets time pass. False when it hangs still. */
  step(dt: number, far: number): boolean;
  /** Moves the points of a line by it. */
  bend(line: Line, share: number): void;
}

export function createSway(): Sway {
  // For each wave: where it is and how fast it goes, across and down.
  const at = new Float64Array(WAVES * 2);
  const speed = new Float64Array(WAVES * 2);
  let left = 0;

  /** It can't stretch, so it can't stay behind for ever. */
  const hold = (far: number): void => {
    let sum = 0;
    for (const a of at) sum += a * a;
    const most = 14 + far * 0.24;
    const size = Math.sqrt(sum);
    if (size <= most) return;
    for (let i = 0; i < at.length; i++) at[i] *= most / size;
  };

  return {
    shift(ax, ay, bx, by, lower, far) {
      for (let n = 1; n <= WAVES; n++) {
        // How much of wave n there is in a straight push from one end to the other, softened for the short waves.
        const k = ((2 / (n * Math.PI)) * Math.sin((n * Math.PI) / (WAVES + 1))) / ((n * Math.PI) / (WAVES + 1));
        const turn = n % 2 ? 1 : -1;
        at[n * 2 - 2] -= k * (ax + turn * bx);
        at[n * 2 - 1] -= k * (ay + turn * by);
      }
      at[1] -= lower;
      hold(far);
    },
    brush(s, vx, vy) {
      for (let n = 1; n <= WAVES; n++) {
        const k = Math.sin(n * Math.PI * s) / n;
        speed[n * 2 - 2] += vx * k * 0.35;
        speed[n * 2 - 1] += vy * k;
      }
    },
    step(dt, far) {
      left = Math.min(0.06, left + dt);
      // A long thread swings slower.
      const base = 2 * Math.PI * 1.3 * Math.pow(200 / Math.max(60, far), 0.4);
      while (left >= STEP) {
        left -= STEP;
        for (let i = 0; i < at.length; i++) {
          const n = 1 + (i >> 1);
          const pace = base * (1 + (n - 1) * 0.8);
          speed[i] += (-pace * pace * at[i] - 2 * LOSS * n * speed[i]) * STEP;
          at[i] += speed[i] * STEP;
        }
      }
      hold(far);
      let most = 0;
      for (let i = 0; i < at.length; i++) most = Math.max(most, Math.abs(at[i]), Math.abs(speed[i]) / 8);
      if (most > 0.05) return true;
      at.fill(0);
      speed.fill(0);
      return false;
    },
    bend(line, share) {
      const last = line.length / 2 - 1;
      for (let i = 1; i < last; i++) {
        const s = (i / last) * Math.PI;
        for (let n = 1; n <= WAVES; n++) {
          const k = Math.sin(n * s) * share;
          line[i * 2] += at[n * 2 - 2] * k;
          line[i * 2 + 1] += at[n * 2 - 1] * k;
        }
      }
    },
  };
}

/** Something that goes to `to` with a little bounce. */
export interface Spring {
  at: number;
  speed: number;
}
/** False when it's there. */
export function spring(it: Spring, to: number, dt: number, pace: number, loss: number): boolean {
  for (let left = Math.min(dt, 0.06); left > 0; left -= STEP) {
    const h = Math.min(left, STEP);
    it.speed += (pace * pace * (to - it.at) - 2 * loss * pace * it.speed) * h;
    it.at += it.speed * h;
  }
  if (Math.abs(to - it.at) > 0.002 || Math.abs(it.speed) > 0.01) return true;
  it.at = to;
  it.speed = 0;
  return false;
}
