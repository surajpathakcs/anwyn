// Times as minutes since midnight: reading what was typed, and which times are offered. Pure.
import { digitOf } from "../internal/typed-text";

export const DAY = 24 * 60;

/** Minutes since midnight of "14:30", or null if it isn't one. */
export function minutesOf(value: string | undefined): number | null {
  const found = /^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/.exec(value ?? "");
  return found ? Number(found[1]) * 60 + Number(found[2]) : null;
}

export const timeOf = (minutes: number): string =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** Whether it lies from `min` to `max`. A `min` later than `max` runs past midnight, as in a native time input. */
export function within(minutes: number, min: number | null, max: number | null): boolean {
  if (min !== null && max !== null && min > max) return minutes >= min || minutes <= max;
  return (min === null || minutes >= min) && (max === null || minutes <= max);
}

/** The times offered, in order from `min`, every `step` minutes. */
export function timesOf(step: number, min: number | null, max: number | null): number[] {
  const by = Number.isFinite(step) && step >= 1 ? Math.floor(step) : 5;
  const from = min ?? 0;
  const to = max ?? DAY - 1;
  const length = to >= from ? to - from : DAY - from + to;
  return Array.from({ length: Math.floor(length / by) + 1 }, (_, i) => (from + i * by) % DAY);
}

/** Which of them is closest, going round the clock either way. */
export function nearest(times: readonly number[], to: number): number {
  const apart = (at: number): number => Math.min(Math.abs(at - to), DAY - Math.abs(at - to));
  return times.reduce((best, at, i) => (apart(at) < apart(times[best]) ? i : best), 0);
}

/** How a locale marks the two halves of the day, and any other words it puts in a time. */
export interface Marks {
  am: readonly string[];
  pm: readonly string[];
  other: readonly string[];
}

const plain = (text: string): string =>
  Array.from(text.normalize("NFKC"), (char) => digitOf(char) ?? char)
    .join("")
    .toLowerCase()
    .replace(/\p{Cf}/gu, "")
    .replace(/([\p{L}])\./gu, "$1")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Reads "2.30pm", "1430", "9" or "noon". Null if it isn't a time. An hour typed without am or pm is taken as written,
 * unless only the other half of the day fits.
 */
export function parseTime(text: string, marks: Marks, fits: (minutes: number) => boolean): number | null {
  let rest = plain(text);
  if (rest === "noon" || rest === "midday") return DAY / 2;
  if (rest === "midnight") return 0;

  let half: "am" | "pm" | null = null;
  const known = [
    ...["am", "a", ...marks.am].map((mark) => ({ mark: plain(mark), is: "am" as const })),
    ...["pm", "p", ...marks.pm].map((mark) => ({ mark: plain(mark), is: "pm" as const })),
  ].sort((a, b) => b.mark.length - a.mark.length);
  const found = known.find(({ mark }) => mark && (rest.endsWith(mark) || rest.startsWith(mark)));
  if (found) {
    half = found.is;
    rest = rest.endsWith(found.mark) ? rest.slice(0, -found.mark.length) : rest.slice(found.mark.length);
  }
  for (const word of marks.other) rest = rest.replace(plain(word), "");
  rest = rest.trim();

  const parts = /^(\d{1,2})(?: ?[:.h,] ?(\d{2})(?::\d{2})?| ?h)?$/.exec(rest) ?? /^(\d{1,2}) ?(\d{2})$/.exec(rest);
  if (!parts) return null;
  const hour = Number(parts[1]);
  const minute = Number(parts.at(2) ?? 0);
  if (minute > 59) return null;
  if (half) {
    if (hour < 1 || hour > 12) return null;
    return ((hour % 12) + (half === "pm" ? 12 : 0)) * 60 + minute;
  }
  if (hour > 23) return null;
  const at = hour * 60 + minute;
  const other = (at + DAY / 2) % DAY;
  return hour >= 1 && hour <= 12 && !parts[1].startsWith("0") && !fits(at) && fits(other) ? other : at;
}
