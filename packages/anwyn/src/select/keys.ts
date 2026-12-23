// Which row a key goes to. Pure.
import { clamp } from "../internal/math";
import type { SelectOption } from "./types";

const PAGE = 8;

/** The nearest row that can be chosen, from `from` on in the direction of `step`. -1 if there's none. */
function nearest(options: readonly SelectOption[], from: number, step: 1 | -1): number {
  for (let i = from; i >= 0 && i < options.length; i += step) if (!options[i].disabled) return i;
  return -1;
}

export const firstOf = (options: readonly SelectOption[]): number => nearest(options, 0, 1);

/** The row `key` moves to from `at`, stopping at the ends, or null if it isn't a moving key. */
export function moveTo(key: string, at: number, options: readonly SelectOption[]): number | null {
  const last = options.length - 1;
  const go = (to: number, step: 1 | -1): number => {
    const from = clamp(to, 0, Math.max(0, last));
    const ahead = nearest(options, from, step);
    if (ahead >= 0) return ahead;
    const back = nearest(options, from, step === 1 ? -1 : 1);
    return back >= 0 ? back : at;
  };
  switch (key) {
    case "ArrowDown":
      return go(at + 1, 1);
    case "ArrowUp":
      return go(at - 1, -1);
    case "PageDown":
      return go(at + PAGE, 1);
    case "PageUp":
      return go(at - PAGE, -1);
    case "Home":
      return go(0, 1);
    case "End":
      return go(last, -1);
    default:
      return null;
  }
}
