// Where a key takes the focus. Pure.
import { addDays, addMonths, clampDay, startOfWeek, type Day } from "./days";

interface Way {
  shift: boolean;
  weekStart: number;
  rtl: boolean;
  min?: Day;
  max?: Day;
}

/** The day a key moves to from `day`, or null if the key isn't one of ours. */
export function moveDay(key: string, day: Day, { shift, weekStart, rtl, min, max }: Way): Day | null {
  const side = rtl ? -1 : 1;
  const steps: Partial<Record<string, () => Day>> = {
    ArrowLeft: () => addDays(day, -side),
    ArrowRight: () => addDays(day, side),
    ArrowUp: () => addDays(day, -7),
    ArrowDown: () => addDays(day, 7),
    Home: () => startOfWeek(day, weekStart),
    End: () => addDays(startOfWeek(day, weekStart), 6),
    PageUp: () => addMonths(day, shift ? -12 : -1),
    PageDown: () => addMonths(day, shift ? 12 : 1),
  };
  const to = steps[key]?.();
  return to ? clampDay(to, min, max) : null;
}

/** The same for a grid of twelve months or years, three across. Returns how far to move. */
export function moveCell(key: string, rtl: boolean): number | null {
  const side = rtl ? -1 : 1;
  const steps: Partial<Record<string, number>> = {
    ArrowLeft: -side,
    ArrowRight: side,
    ArrowUp: -3,
    ArrowDown: 3,
    PageUp: -12,
    PageDown: 12,
  };
  return steps[key] ?? null;
}
