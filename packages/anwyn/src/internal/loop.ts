import { observeInView } from "./in-view";

export interface Loop {
  /** Starts the loop if it's asleep. Safe to call often (from every pointermove). */
  wake(): void;
  /** Stops for good and releases everything. */
  dispose(): void;
  /** True while a frame is scheduled. */
  readonly running: boolean;
}

export interface LoopOptions {
  /**
   * Called once per frame while awake. `dt` is in seconds, clamped to 0..0.05 (the first frame after
   * waking gets 1/60). `now` is the rAF timestamp in ms. Return true to keep going, false to sleep.
   */
  step: (dt: number, now: number) => boolean;
  /** When given, the loop pauses while this element is out of view. */
  target?: Element | null;
  /** Margin for the view check. Default "100px". */
  rootMargin?: string;
}

/**
 * A requestAnimationFrame loop that sleeps when nothing moves, pauses while its element is offscreen
 * or the tab is hidden, and resumes where it was (no time jump) when it comes back.
 */
export function createLoop({ step, target, rootMargin = "100px" }: LoopOptions): Loop {
  let raf = 0;
  let last = -1;
  let awake = false;
  let visible = !target;
  let hidden = document.hidden;
  let disposed = false;

  const canRun = (): boolean => visible && !hidden && !disposed;
  const frame = (now: number): void => {
    raf = 0;
    if (!canRun()) return;
    const dt = last < 0 ? 1 / 60 : Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    awake = step(dt, now);
    if (awake) raf = requestAnimationFrame(frame);
    else last = -1;
  };
  const schedule = (): void => {
    if (!raf && canRun()) raf = requestAnimationFrame(frame);
  };
  const pause = (): void => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    last = -1;
  };
  const onVisibility = (): void => {
    hidden = document.hidden;
    if (hidden) pause();
    else if (awake) schedule();
  };
  document.addEventListener("visibilitychange", onVisibility);
  const unobserve = target
    ? observeInView(
        target,
        (v) => {
          visible = v;
          if (!v) pause();
          else if (awake) schedule();
        },
        { rootMargin },
      )
    : () => {};

  return {
    wake() {
      awake = true;
      schedule();
    },
    dispose() {
      disposed = true;
      pause();
      document.removeEventListener("visibilitychange", onVisibility);
      unobserve();
    },
    get running() {
      return raf !== 0;
    },
  };
}

/**
 * Runs a simulation at a fixed rate whatever the screen's refresh rate. Call `advance(dt, step)` once per
 * frame with a stable `step` function (not an inline arrow: no per-frame allocation). At most `maxSteps`
 * steps per frame; time beyond that is dropped, so a slow frame slows the simulation instead of exploding it.
 */
export function createFixedStep(hz = 60, maxSteps = 4) {
  const h = 1 / hz;
  let acc = 0;
  return {
    h,
    advance(dt: number, stepFn: (h: number) => void): number {
      acc = Math.min(acc + dt, h * maxSteps);
      let n = 0;
      while (acc >= h - 1e-9) {
        stepFn(h);
        acc -= h;
        n++;
      }
      return n;
    },
    reset() {
      acc = 0;
    },
  };
}
