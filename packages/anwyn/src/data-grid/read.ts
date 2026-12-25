// Turns what's typed or pasted into a value, and a value into text that reads back as the same. Pure.
import { isDay, makeDay, partsOf, type Day } from "../internal/days";
import { plain, tokensOf, type Words } from "../internal/day-words";
import type { DataGridLabels, GridKind, GridOption, GridValue } from "./types";
import { isEmpty } from "./values";

export interface Kind {
  kind: GridKind;
  options: readonly GridOption[];
}

export type Read = { value: GridValue; reason?: undefined } | { reason: string };

export interface Reader {
  /** As it's typed. */
  write: (value: GridValue, column: Kind) => string;
  /** As it's shown, when the column has no `format`. */
  show: (value: GridValue, column: Kind) => string;
  /** For the clipboard: what a spreadsheet in any language takes for the same thing. */
  copy: (value: GridValue, column: Kind) => string;
  /** `today` settles the year of a date typed without one. */
  read: (text: string, column: Kind, today: Day) => Read;
}

const YES = ["true", "yes", "y", "1", "x", "on", "\u2713", "\u2714", "\u2611"];
const NO = ["false", "no", "n", "0", "off", "\u2610", "-"];
const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const BLANK = /[\s\u061c\u200e\u200f]/g;
/** What's written about a number, at either end of it. */
const BEFORE = /^(?:([+-])|(\p{Sc})|([%\u066a])|(\())\s*/u;
const AFTER = /\s*(?:(\p{Sc})|([%\u066a])|(\)))$/u;
/** Spaces stand between thousands, and nowhere else. */
const SPACED = /^\d{1,3}(?:[ \u00a0\u2009\u202f]\d{3})+$/;

/** Takes the signs off both ends of a number. Null if one comes twice, or a bracket stands alone. */
function bareOf(text: string): { rest: string; minus: boolean; percent: boolean } | null {
  let rest = text;
  let [sign, money, percent, opened, closed] = ["", 0, 0, 0, 0];
  for (let found = BEFORE.exec(rest); found; found = BEFORE.exec(rest)) {
    if (found[1] && sign) return null;
    sign ||= found[1];
    if (found[2]) money++;
    if (found[3]) percent++;
    if (found[4]) opened++;
    rest = rest.slice(found[0].length);
  }
  for (let found = AFTER.exec(rest); found; found = AFTER.exec(rest)) {
    if (found[1]) money++;
    if (found[2]) percent++;
    if (found[3]) closed++;
    rest = rest.slice(0, found.index);
  }
  if (money > 1 || percent > 1 || opened > 1 || opened !== closed || (opened > 0 && sign)) return null;
  // Brackets are how accountants write what's owed.
  return { rest, minus: sign === "-" || opened > 0, percent: percent > 0 };
}

/** Reads a number as this locale writes it. Null for none that can be read. */
function numberReader(locale: string): (text: string) => number | null {
  const marks = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).formatToParts(-1234567.8);
  const mark = (type: Intl.NumberFormatPartTypes, or: string): string =>
    (marks.find((part) => part.type === type)?.value ?? or).replace(BLANK, "");
  const [group, decimal, minus] = [mark("group", ""), mark("decimal", "."), mark("minusSign", "-")];
  const plainly = new Intl.NumberFormat(locale, { useGrouping: false });
  const digits = Array.from({ length: 10 }, (_, n) => plainly.format(n));
  // A lone mark is a thousand only with three digits after it: 1,234 but not 1,23.
  const grouped = group ? new RegExp(`^\\d{1,3}(${escape(group)}\\d{2,3})*${escape(group)}\\d{3}$`) : null;

  return (text) => {
    let latin = text.replace(/[\u061c\u200e\u200f]/g, "").trim();
    if (digits[1] !== "1") digits.forEach((digit, n) => (latin = latin.replaceAll(digit, String(n))));
    const bare = bareOf(latin.replaceAll(minus || "-", "-").replace(/\u2212/g, "-"));
    if (!bare) return null;
    const rest = group === "\u2019" ? bare.rest.replaceAll("'", group) : bare.rest;
    const [given, fraction, ...more] = rest.split(decimal);
    if (more.length > 0) return null;
    const whole = SPACED.test(given) ? given.replace(BLANK, "") : given;
    if (group && whole.includes(group) && !grouped?.test(whole)) return null;
    // A computer's own way, 1.5E+07, as a spreadsheet writes what doesn't fit its column.
    const number = (group ? whole.replaceAll(group, "") : whole) + (rest.includes(decimal) ? `.${fraction}` : "");
    if (!/^(\d+(\.\d*)?|\.\d+)(e[+-]?\d+)?$/i.test(number)) return null;
    const found = Number(number) * (bare.minus ? -1 : 1);
    if (!isFinite(found)) return null;
    return bare.percent ? Number((found / 100).toPrecision(15)) : found;
  };
}

/** Reads "24/12/2026", "24 dec", "Dec 24th, 2026" or "2026-12-24", with a time after it or not. "" for none. */
export function readDay(text: string, { order, monthNames, fillers }: Words, today: Day): Day {
  const now = partsOf(today || "2000-01-01").year;
  const numbers: string[] = [];
  let month = 0;
  for (const token of tokensOf(text.replace(/[T\s]+\d{1,2}[:.]\d\d([:.]\d\d(\.\d+)?)?\s*([ap]\.?m\.?|z)?$/i, ""))) {
    if (/^\d/.test(token)) {
      numbers.push(token);
      continue;
    }
    const exact = monthNames.findIndex((names) => names.includes(token));
    const starts = monthNames.flatMap((names, i) => (names.some((name) => name.startsWith(token)) ? [i] : []));
    const named = exact >= 0 ? exact : token.length > 2 && starts.length === 1 ? starts[0] : -1;
    if (named >= 0 && month) return "";
    if (named >= 0) month = named + 1;
    else if (!fillers.includes(token)) return "";
  }
  if (numbers.length + (month ? 1 : 0) < 2 || numbers.length > (month ? 2 : 3)) return "";
  let [date, year]: (string | undefined)[] = numbers;
  if (month === 0) {
    if (numbers[0].length === 4) [year, month, date] = [numbers[0], Number(numbers[1]), numbers.at(2)];
    // "26/12/24" where the year comes first.
    else if (order === "ymd" && numbers.length === 3 && numbers[2].length < 3)
      [year, month, date] = [numbers[0], Number(numbers[1]), numbers[2]];
    else {
      const first = order === "dmy" ? 1 : 0;
      [date, month, year] = [numbers[1 - first], Number(numbers[first]), numbers.at(2)];
    }
  } else if (date.length === 4) [date, year] = [year, date];
  if (date === undefined || date.length > 2) return "";
  if (year !== undefined && year.length !== 4 && year.length !== 2) return "";
  // Two digits mean the year ending so that's nearest to now.
  const near = now - (now % 100) + Number(year);
  const full = year?.length === 2 ? (near - now > 50 ? near - 100 : now - near > 50 ? near + 100 : near) : Number(year);
  return makeDay(year === undefined ? now : full, month, Number(date));
}

export function readerOf(locale: string, words: Words, say: DataGridLabels): Reader {
  const toNumber = numberReader(locale);
  const shown = new Intl.NumberFormat(locale, { maximumFractionDigits: 10 });
  const typed = new Intl.NumberFormat(locale, { maximumFractionDigits: 15, useGrouping: false });
  const label = (value: GridValue, { options }: Kind): string =>
    options.find((option) => option.value === value)?.label ?? String(value);
  const text =
    (number: Intl.NumberFormat, day: (day: Day) => string) =>
    (value: GridValue, column: Kind): string => {
      if (value === null || value === "") return "";
      if (typeof value === "number") return isFinite(value) ? number.format(value) : "";
      if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
      if (column.kind === "choice") return label(value, column);
      return column.kind === "date" && isDay(value) ? day(value) : value;
    };

  return {
    write: text(typed, words.field),
    show: text(shown, words.field),
    copy: text(typed, (day) => day),
    read(given, column, today) {
      const { kind, options } = column;
      if (kind === "text") return { value: given };
      const asked = given.trim();
      const low = plain(asked);
      if (kind === "check") {
        if (asked === "" || NO.includes(low)) return { value: false };
        return YES.includes(low) ? { value: true } : { reason: say.notCheck(asked) };
      }
      if (asked === "") return { value: null };
      if (kind === "number") {
        const value = toNumber(asked);
        return value === null ? { reason: say.notNumber(asked) } : { value };
      }
      if (kind === "date") {
        const value = readDay(asked, words, today);
        return value ? { value } : { reason: say.notDate(asked) };
      }
      const option =
        options.find((one) => one.label === asked || one.value === asked) ??
        options.find((one) => plain(one.label) === low || plain(one.value) === low);
      return option ? { value: option.value } : { reason: say.notChoice(asked) };
    },
  };
}

/** What Delete leaves in a cell. */
export const nothing = (kind: GridKind): GridValue => (kind === "text" ? "" : kind === "check" ? false : null);

/** The choices for what's typed: the one it names, those that start with it, then those that hold it. All for nothing. */
export function choicesFor(options: readonly GridOption[], typed: string): readonly GridOption[] {
  const low = plain(typed.trim());
  if (isEmpty(low)) return options;
  const ranks = options.map(({ label }) => {
    const name = plain(label);
    return name === low ? 0 : name.startsWith(low) ? 1 : name.includes(low) ? 2 : 3;
  });
  return [0, 1, 2].flatMap((rank) => options.filter((_, i) => ranks[i] === rank));
}
