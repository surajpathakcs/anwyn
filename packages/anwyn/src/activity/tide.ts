// The one entrance: the squares wait until first seen, then come in. CSS does the moving. No React.
import { observeInView } from "../internal/in-view";

const LASTS = 900;

export interface Tide {
  /** Motion was switched on or off. */
  still(on: boolean): void;
  dispose(): void;
}

export function createTide(root: HTMLElement, still: boolean, seen: { current: boolean }): Tide {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stop: (() => void) | undefined;
  const state = (next: "waiting" | "tide" | "ready" | "still"): void => {
    root.dataset.anwynState = next;
  };
  const halt = (): void => {
    stop?.();
    stop = undefined;
    clearTimeout(timer);
  };
  const come = (inView: boolean): void => {
    if (!inView || seen.current) return;
    seen.current = true;
    stop?.();
    state("tide");
    timer = setTimeout(() => state("ready"), LASTS);
  };

  if (still) state("still");
  else if (seen.current) state("ready");
  else {
    state("waiting");
    stop = observeInView(root, come, { threshold: 0.2 });
  }

  return {
    still(on) {
      if (on === (root.dataset.anwynState === "still")) return;
      halt();
      if (on) seen.current = true;
      state(on ? "still" : "ready");
    },
    dispose: halt,
  };
}
