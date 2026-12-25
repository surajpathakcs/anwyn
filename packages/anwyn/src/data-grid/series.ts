// What dragging the corner fills in: a clear series goes on, anything else is repeated. Pure.
import { addDays, addMonths, daysBetween, daysInMonth, isDay, partsOf } from "../internal/days";
import type { GridValue } from "./types";

const placesOf = (n: number): number => {
  const [digits, power = "0"] = String(n).split("e");
  return Math.max(0, (digits.split(".").at(1) ?? "").length - Number(power));
};

type Next = (step: number) => GridValue;

/** `step` counts on from the last one, or back from the first. */
function numbers(values: readonly number[]): Next | null {
  if (values.length < 2) return null;
  const places = Math.min(12, Math.max(...values.map(placesOf)));
  const tidy = (n: number): number => Number(n.toFixed(places));
  const by = tidy(values[1] - values[0]);
  if (values.some((value, i) => i > 0 && tidy(value - values[i - 1]) !== by)) return null;
  return (step) => tidy(values[step < 0 ? 0 : values.length - 1] + by * step);
}

function dates(values: readonly string[]): Next | null {
  const first = values[0];
  const last = values[values.length - 1];
  const from = (step: number): string => (step < 0 ? first : last);
  if (values.length === 1) return (step) => addDays(from(step), step) || null;

  const monthsOf = (day: string): number => partsOf(day).year * 12 + partsOf(day).month;
  const months = monthsOf(values[1]) - monthsOf(first);
  // The 31st, the 28th, the 31st: each month's last day.
  const ends = values.every((day) => partsOf(day).date === daysInMonth(partsOf(day).year, partsOf(day).month));
  const kept = values.every(
    (day, i) =>
      (ends || partsOf(day).date === partsOf(first).date) &&
      (i === 0 || monthsOf(day) - monthsOf(values[i - 1]) === months),
  );
  if (months !== 0 && kept)
    return (step) => {
      const day = addMonths(from(step), months * step);
      if (!ends) return day || null;
      const { year, month } = partsOf(day);
      return `${day.slice(0, 8)}${daysInMonth(year, month)}`;
    };

  const by = daysBetween(first, values[1]);
  if (values.some((day, i) => i > 0 && daysBetween(values[i - 1], day) !== by)) return null;
  return (step) => addDays(from(step), by * step) || null;
}

/** The next `count` values after these, or before them when `back`, nearest first. */
export function goOn(values: readonly GridValue[], count: number, back: boolean): GridValue[] {
  const next = values.every((value) => typeof value === "number")
    ? numbers(values)
    : values.every((value) => typeof value === "string" && isDay(value))
      ? dates(values as readonly string[])
      : null;
  const { length } = values;
  return Array.from({ length: count }, (_, i) => {
    if (next) return next(back ? -i - 1 : i + 1);
    return back ? values[length - 1 - (i % length)] : values[i % length];
  });
}
