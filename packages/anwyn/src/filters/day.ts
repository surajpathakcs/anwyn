// Reads a typed day: "8 jan", "January 8th 2027", "8/1/2027", "2027-01-08". Pure.
import { daysBetween, isDay, makeDay, partsOf, type Day } from "../internal/days";
import { tokensOf, type Words } from "../internal/day-words";

/** The month a word names, 1 to 12, or 0: a whole name, or three letters or more of only one. */
function monthNamed(word: string, names: string[][]): number {
  const exact = names.findIndex((all) => all.includes(word));
  if (exact >= 0 || word.length < 3) return exact + 1;
  const starts = names.flatMap((all, i) => (all.some((name) => name.startsWith(word)) ? [i + 1] : []));
  return starts.length === 1 ? starts[0] : 0;
}

/** The day, or null. It needs a day and a month: "8" could be anything. Without a year it's the nearest to today. */
export function readDay(text: string, words: Words, today: Day): Day | null {
  const typed = text.trim();
  if (isDay(typed)) return typed;
  const tokens = tokensOf(typed).filter((token) => !words.fillers.includes(token));
  const numbers = tokens.filter((token) => /^\d/.test(token));
  const names = tokens.filter((token) => !/^\d/.test(token));
  if (names.length > 1) return null;
  if (names.length === 0) {
    const all = /^(\d{1,2})([./-])(\d{1,2})\2(\d{4})$/.exec(typed);
    if (!all) return null;
    const [date, month] = words.order === "dmy" ? [all[1], all[3]] : [all[3], all[1]];
    return makeDay(Number(all[4]), Number(month), Number(date)) || null;
  }
  const month = monthNamed(names[0], words.monthNames);
  const [date, year] = numbers;
  if (!month || numbers.length < 1 || numbers.length > 2 || date.length > 2) return null;
  if (year) return (year.length === 4 && makeDay(Number(year), month, Number(date))) || null;
  // A 29 February may be years away.
  const near = Array.from({ length: 17 }, (_, i) => makeDay(partsOf(today).year + i - 8, month, Number(date)))
    .filter(Boolean)
    .sort((a, b) => Math.abs(daysBetween(today, a)) - Math.abs(daysBetween(today, b)));
  return near.at(0) ?? null;
}
