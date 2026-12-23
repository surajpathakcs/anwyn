// How a locale writes days. Every format is in UTC, so server and browser say the same.
import { firstOfMonth, serialOf, type Day, type Month } from "./days";

export const FALLBACK_LOCALE = "en-GB";

export type Order = "dmy" | "mdy" | "ymd";

export interface Words {
  /** "23 Dec 2026", as the field shows it. */
  field: (day: Day) => string;
  /** "Wednesday 23 December 2026", a day's name for screen readers. */
  full: (day: Day) => string;
  /** "December 2026". */
  title: (month: Month) => string;
  /** The twelve months, short, January first. */
  months: string[];
  /** Weekdays from Sunday: short for the eye, long for the ear. */
  weekdays: { short: string; long: string }[];
  /** How a date in figures is ordered. */
  order: Order;
  /** Every name of each month, January first: what typed text is matched against. */
  monthNames: string[][];
  /** Words a date may carry that say nothing: weekdays, "de", ordinal endings. */
  fillers: string[];
}

/** Lower case, without accents. Other marks stay: some scripts spell with them. */
export const plain = (text: string): string =>
  text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
// A dot inside an abbreviation, as in Thai months, doesn't end the word.
export const tokensOf = (text: string): string[] =>
  plain(text)
    .replace(/([\p{L}\p{M}])\.(?=\p{L})/gu, "$1")
    .match(/\d+|[\p{L}\p{M}]+/gu) ?? [];

/** Whether `Intl` can use this locale at all. */
export function isLocale(locale: string): boolean {
  try {
    return Intl.DateTimeFormat.supportedLocalesOf(locale).length > 0;
  } catch {
    return false;
  }
}

// A list of our own: not every browser can say where a week starts, and they must agree with the server.
const SUNDAY =
  "AG AS BD BR BS BT BW BZ CA CO DM DO ET GT GU HK HN ID IL IN JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW";
const SATURDAY = "AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY";

/** The first day of the week where the locale is spoken: 0 is Sunday. Monday when in doubt. */
export function weekStartOf(locale: string): number {
  try {
    const { region } = new Intl.Locale(locale).maximize();
    if (region && SUNDAY.split(" ").includes(region)) return 0;
    if (region && SATURDAY.split(" ").includes(region)) return 6;
  } catch {
    // Not a locale: Monday.
  }
  return 1;
}

const at = (day: Day): number => serialOf(day) * 86_400_000;

export function wordsOf(locale: string): Words {
  const format = (options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC", calendar: "gregory", numberingSystem: "latn" });
  const field = format({ day: "numeric", month: "short", year: "numeric" });
  const full = format({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const title = format({ month: "long", year: "numeric" });
  const short = format({ month: "short" });
  const long = format({ month: "long" });
  const inDate = format({ day: "numeric", month: "long" });
  const weekShort = format({ weekday: "short" });
  const weekLong = format({ weekday: "long" });

  const each = Array.from({ length: 12 }, (_, i) => at(`2027-${String(i + 1).padStart(2, "0")}-01`));
  // 3 January 2027 was a Sunday.
  const week = Array.from({ length: 7 }, (_, i) => at(`2027-01-0${i + 3}`));
  const partOf = (formatter: Intl.DateTimeFormat, time: number): string =>
    formatter.formatToParts(time).find((part) => part.type === "month")?.value ?? "";
  const figures = format({ day: "2-digit", month: "2-digit", year: "numeric" })
    .formatToParts(at("2027-01-03"))
    .map((part) => (part.type === "day" ? "d" : part.type === "month" ? "m" : part.type === "year" ? "y" : ""))
    .join("");

  // A month is written differently alone, within a date, and short: all of them may be typed.
  const monthNames = each.map((time) => [
    ...new Set(
      [long.format(time), short.format(time), partOf(inDate, time), partOf(field, time), partOf(full, time)]
        .map((name) => tokensOf(name).join(""))
        .filter((name) => /\p{L}/u.test(name) && !/\d/.test(name)),
    ),
  ]);
  const literals = [field, full].flatMap((formatter) =>
    formatter
      .formatToParts(at("2027-01-03"))
      .filter((part) => part.type === "literal")
      .flatMap((part) => tokensOf(part.value)),
  );
  const weekdays = week.map((time) => ({ short: weekShort.format(time), long: weekLong.format(time) }));

  return {
    field: (day) => field.format(at(day)),
    full: (day) => full.format(at(day)),
    title: (month) => title.format(at(firstOfMonth(month))),
    months: each.map((time) => short.format(time)),
    weekdays,
    order: figures === "mdy" || figures === "ymd" ? figures : "dmy",
    monthNames,
    fillers: [
      ...literals,
      ...weekdays.flatMap((day) => [...tokensOf(day.short), ...tokensOf(day.long)]),
      ...["st", "nd", "rd", "th", "of", "the"],
    ],
  };
}
