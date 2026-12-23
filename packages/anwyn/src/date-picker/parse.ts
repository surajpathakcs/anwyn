// Reads a typed date: "3 jan", "03/01/2027", "January 3rd", "2027-01-03". Pure.
import { clampDay, daysBetween, makeDay, partsOf, type Day } from "../internal/days";
import { tokensOf, wordsOf, type Words } from "../internal/day-words";

const ENGLISH = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];

export interface ParseContext {
  /** The present day, which settles a year that wasn't typed. */
  today: Day;
  min?: Day;
  max?: Day;
}

/** The month a word names, 1 to 12, or 0: a whole name, or the start of only one. */
function monthNamed(word: string, names: string[][]): number {
  for (const sets of [names, ENGLISH.map((name) => [name])]) {
    const exact = sets.findIndex((set) => set.includes(word));
    if (exact >= 0) return exact + 1;
    if (word.length < 3) continue;
    const starts = sets.flatMap((set, i) => (set.some((name) => name.startsWith(word)) ? [i + 1] : []));
    if (starts.length === 1) return starts[0];
  }
  return 0;
}

/** "27" means the year ending so that is nearest to now. */
function fullYear(token: string, now: number): number {
  const year = Number(token);
  if (token.length === 4) return year;
  if (token.length !== 2) return 0;
  const near = now - (now % 100) + year;
  return near - now > 50 ? near - 100 : now - near > 50 ? near + 100 : near;
}

/** The year nearest to now that keeps the day within bounds, leaning forwards. */
function withoutYear(month: number, date: number, { today, min, max }: ParseContext): Day {
  const base = clampDay(today, min, max);
  const { year } = partsOf(base);
  // Eight years on always has a 29 February.
  const days = Array.from({ length: 10 }, (_, i) => makeDay(year + i - 1, month, date)).filter(Boolean);
  const within = days.filter((day) => clampDay(day, min, max) === day);
  const away = (day: Day): number => {
    const by = daysBetween(base, day);
    return by < 0 ? 0.5 - by : by;
  };
  return (within.length > 0 ? within : days).sort((a, b) => away(a) - away(b)).at(0) ?? "";
}

/** The day that was typed, or "" if it can't be read as one. */
export function parseDay(text: string, locale: string, context: ParseContext, words: Words = wordsOf(locale)): Day {
  const numbers: string[] = [];
  let month = 0;
  for (const token of tokensOf(text)) {
    if (/^\d/.test(token)) {
      numbers.push(token);
      continue;
    }
    const named = monthNamed(token, words.monthNames);
    if (named) {
      if (month) return "";
      month = named;
    } else if (!words.fillers.includes(token)) {
      return "";
    }
  }

  const now = partsOf(context.today).year;
  const count = numbers.length + (month ? 1 : 0);
  if (count < 2 || count > 3) return "";

  let year: string | undefined;
  let date: string;
  if (count === 3 && numbers[0].length === 4) {
    year = numbers[0];
    date = numbers[numbers.length - 1];
    month ||= Number(numbers[1]);
  } else if (month) {
    [date, year] = numbers;
    // "2027 3 January" and the like.
    if (date.length === 4) return "";
  } else {
    const monthFirst = words.order !== "dmy";
    date = numbers[monthFirst ? 1 : 0];
    month = Number(numbers[monthFirst ? 0 : 1]);
    year = numbers.at(2);
  }
  if (date.length > 2) return "";
  if (year === undefined) return withoutYear(month, Number(date), context);
  const full = fullYear(year, now);
  return full ? makeDay(full, month, Number(date)) : "";
}
