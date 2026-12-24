// Where a key takes a slider. Pure.
import { clamp } from "../internal/math";

const STEP: Record<string, number> = {
  ArrowRight: 1,
  ArrowUp: 1,
  ArrowLeft: -1,
  ArrowDown: -1,
  PageUp: 10,
  PageDown: -10,
};

/** The new value, in whole steps from 0 to `max`, or null for a key that isn't for a slider. */
export function step(key: string, tens: boolean, value: number, max: number): number | null {
  if (key === "Home") return 0;
  if (key === "End") return max;
  if (!(key in STEP)) return null;
  const by = STEP[key] * (tens && key.startsWith("Arrow") ? 10 : 1);
  return clamp(value + by, 0, max);
}
