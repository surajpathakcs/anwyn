// Days as "2026-12-23" strings, counted without `Date`, so no time zone can move one. Pure.

export type Day = string;
/** "2026-12". */
export type Month = string;

export interface DayParts {
  year: number;
  /** 1 to 12. */
  month: number;
  date: number;
}

const pad = (n: number, width = 2): string => String(n).padStart(width, "0");
const LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export const isLeap = (year: number): boolean => year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
export const daysInMonth = (year: number, month: number): number =>
  month === 2 && isLeap(year) ? 29 : LENGTHS[month - 1];

/** The day, or "" when there is no such day. Years run from 1 to 9999. */
export function makeDay(year: number, month: number, date: number): Day {
  if (!Number.isInteger(year) || year < 1 || year > 9999) return "";
  if (!Number.isInteger(month) || month < 1 || month > 12) return "";
  if (!Number.isInteger(date) || date < 1 || date > daysInMonth(year, month)) return "";
  return `${pad(year, 4)}-${pad(month)}-${pad(date)}`;
}

export function partsOf(day: Day): DayParts {
  return { year: Number(day.slice(0, 4)), month: Number(day.slice(5, 7)), date: Number(day.slice(8, 10)) };
}

export function isDay(text: string): boolean {
  if (!/^\d{4}-\d\d-\d\d$/.test(text)) return false;
  const { year, month, date } = partsOf(text);
  return makeDay(year, month, date) === text;
}

/** How many days after 1 January 1970. */
export function serialOf(day: Day): number {
  const { year, month, date } = partsOf(day);
  // Counted in years that begin in March, which puts the leap day last.
  const y = month <= 2 ? year - 1 : year;
  const era = Math.floor(y / 400);
  const ofEra = y - era * 400;
  const ofYear = Math.floor((153 * (month > 2 ? month - 3 : month + 9) + 2) / 5) + date - 1;
  const dayOfEra = ofEra * 365 + Math.floor(ofEra / 4) - Math.floor(ofEra / 100) + ofYear;
  return era * 146097 + dayOfEra - 719468;
}

export function dayOfSerial(serial: number): Day {
  const z = serial + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const date = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const month = mp < 10 ? mp + 3 : mp - 9;
  return makeDay(yoe + era * 400 + (month <= 2 ? 1 : 0), month, date);
}

export const compareDays = (a: Day, b: Day): number => (a < b ? -1 : a > b ? 1 : 0);
export const addDays = (day: Day, count: number): Day => dayOfSerial(serialOf(day) + count);
/** From `a` to `b`: the nights of a stay. Negative when `b` is earlier. */
export const daysBetween = (a: Day, b: Day): number => serialOf(b) - serialOf(a);
/** 0 is Sunday, as in `Date.getDay`. */
export const weekdayOf = (day: Day): number => (((serialOf(day) + 4) % 7) + 7) % 7;
export const startOfWeek = (day: Day, weekStart: number): Day => addDays(day, -((weekdayOf(day) - weekStart + 7) % 7));

export const monthOf = (day: Day): Month => day.slice(0, 7);
export const firstOfMonth = (month: Month): Day => `${month}-01`;

export function addToMonth(month: Month, count: number): Month {
  const all = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + count;
  const year = Math.min(9999, Math.max(1, Math.floor(all / 12)));
  return `${pad(year, 4)}-${pad((((all % 12) + 12) % 12) + 1)}`;
}

/** The same date so many months on, or the last day of a month too short for it. */
export function addMonths(day: Day, count: number): Day {
  const month = addToMonth(monthOf(day), count);
  const { year, month: m } = partsOf(firstOfMonth(month));
  return makeDay(year, m, Math.min(partsOf(day).date, daysInMonth(year, m)));
}

/** Keeps a day within the bounds that are given. */
export function clampDay(day: Day, min?: Day, max?: Day): Day {
  if (min && day < min) return min;
  if (max && day > max) return max;
  return day;
}

/** A month in weeks of seven, with "" where a day belongs to another month. */
export function monthGrid(month: Month, weekStart: number): Day[][] {
  const first = firstOfMonth(month);
  const { year, month: m } = partsOf(first);
  const lead = (weekdayOf(first) - weekStart + 7) % 7;
  const length = daysInMonth(year, m);
  return Array.from({ length: Math.ceil((lead + length) / 7) }, (_, week) =>
    Array.from({ length: 7 }, (__, i) => {
      const date = week * 7 + i - lead + 1;
      return date < 1 || date > length ? "" : makeDay(year, m, date);
    }),
  );
}
