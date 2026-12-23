import { createLoop } from "../internal/loop";
import { damp } from "../internal/math";
import { breathe, glide, type Glide } from "./glide";
import type { ProgressStatus } from "./types";

export interface BarInput {
  /** 0 to 100, or null while it isn't known. */
  value: number | null;
  status: ProgressStatus;
  /** Reduced motion: go there at once. */
  still: boolean;
}

export interface Bar {
  set(input: BarInput): void;
  dispose(): void;
}

/** The piece that stands for "not known" when nothing may move. */
const STILL_PIECE = [35, 65] as const;

/** Where the two ends of the bar are before anything has moved. */
export function startOf({ value, status }: Omit<BarInput, "still">): [from: number, to: number] {
  if (status === "done") return [0, 100];
  return value === null ? breathe(0) : [0, value];
}

/**
 * Moves the ends of the fill, and tells `show` the whole number reached and whether it has arrived.
 * `show` is called only when one of the two changes.
 */
export function createBar(fill: HTMLElement, first: BarInput, show: (figure: number, arrived: boolean) => void): Bar {
  let input = first;
  const [a, b] = startOf(first);
  const from: Glide = { x: a, v: 0 };
  const to: Glide = { x: b, v: 0 };
  let time = 0;
  /** Set while the bar may move back: it is becoming the bar from something else. */
  let free = false;
  let figure = Math.floor(b);
  let arrived = first.value !== null || first.status === "done";

  const paint = (there: boolean): void => {
    fill.style.setProperty("--anwyn-progress-from", `${from.x}%`);
    fill.style.setProperty("--anwyn-progress-to", `${to.x}%`);
    const next = Math.floor(to.x + 0.001);
    if (next === figure && there === arrived) return;
    figure = next;
    arrived = there;
    show(figure, arrived);
  };

  const loop = createLoop({
    target: fill.parentElement,
    step(dt) {
      const { value, status, still } = input;
      if (status === "failed" || still) return false;
      if (status === "busy" && value === null) {
        time += dt;
        const [start, end] = breathe(time);
        from.x = damp(from.x, start, 8, dt);
        to.x = damp(to.x, end, 8, dt);
        paint(false);
        return true;
      }
      const goal = status === "done" ? 100 : (value ?? 0);
      const startThere = glide(from, 0, dt);
      const endThere = glide(to, free ? goal : Math.max(goal, to.x), dt);
      if (endThere) free = false;
      paint(startThere && endThere);
      return !(startThere && endThere);
    },
  });

  return {
    set(next) {
      const before = input;
      input = next;
      const { value, status, still } = next;
      if (status === "failed") {
        from.v = to.v = 0;
        return;
      }
      const unknown = status === "busy" && value === null;
      const wasUnknown = before.status !== "done" && before.value === null;
      if (still) {
        const held = wasUnknown || before.status === "done" || value === 0 ? 0 : to.x;
        [from.x, to.x] = unknown ? STILL_PIECE : [0, status === "done" ? 100 : Math.max(value ?? 0, held)];
        paint(!unknown);
        return;
      }
      if (unknown) from.v = to.v = 0;
      else if (wasUnknown || before.status === "done") free = true;
      else if (value === 0 && status === "busy") {
        from.x = to.x = from.v = to.v = 0;
        paint(true);
      }
      loop.wake();
    },
    dispose: () => loop.dispose(),
  };
}
