// How a locale writes times and stretches of days. Every format is in UTC, so server and browser say the same.
import { weekdayOfSerial, DAY, dayOf, type Span } from "./stamps";
import type { Item } from "./items";
import type { EventCalendarLabels, EventCalendarView } from "./types";

export interface TimeWords {
  /** "09:45". */
  time: (stamp: number) => string;
  /** "09", or "9 AM": down the side. */
  hour: (hour: number) => string;
  /** "Thursday 24 December". */
  day: (serial: number) => string;
  /** "Thu". */
  weekday: (serial: number) => string;
  /** "24". */
  date: (serial: number) => string;
  /** What's shown, as a heading. */
  title: (view: EventCalendarView, date: number, days: readonly number[]) => string;
  /** On an event: "09:45–10:45", or its days. */
  brief: (span: Span, allDay: boolean) => string;
  /** While it's carried from day to day: "24 Dec, 09:45", or its days. */
  held: (span: Span, allDay: boolean) => string;
  /** Of something that lasts for days: "24 Dec, 15:00 – 26 Dec, 11:00", or its days. */
  stay: (span: Span, allDay: boolean) => string;
  /** For the ear: "Thursday 24 December, 09:45 to 10:45". */
  when: (span: Span, allDay: boolean) => string;
  /** An event's name: its title, when it is, and its note. */
  name: (item: Item) => string;
}

export function timeWordsOf(locale: string, labels: EventCalendarLabels): TimeWords {
  const format = (options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC", calendar: "gregory" });
  // Node and the browsers differ in which narrow space they put before "AM".
  const tidy = (text: string): string => text.replace(/[\u2009\u202f]/g, " ");
  // Nor do they agree on spaces around the dash: "21–27 December", but "24 Dec – 2 Jan".
  const range = (as: Intl.DateTimeFormat, from: number, to: number): string =>
    tidy(as.formatRange(from, to)).replace(/^([^–]*?) *– */, (_, start: string) =>
      /^[\d.]+$/.test(start) ? `${start}–` : `${start} – `,
    );
  const ms = (stamp: number): number => stamp * 60_000;
  const clock = format({ hour: "numeric", minute: "2-digit" });
  const hours = format({ hour: "numeric" });
  const full = format({ weekday: "long", day: "numeric", month: "long" });
  const whole = format({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const short = format({ day: "numeric", month: "short" });
  const weekdays = format({ weekday: "short" });
  const dates = format({ day: "numeric" });
  const months = format({ month: "long", year: "numeric" });
  const stretch = format({ day: "numeric", month: "long", year: "numeric" });
  const cut = format({ day: "numeric", month: "short", year: "numeric" });

  const time = (stamp: number): string => tidy(clock.format(ms(stamp)));
  const day = (serial: number): string => tidy(full.format(ms(serial * DAY)));
  const when = (span: Span, allDay: boolean): string => {
    const [first, last] = [dayOf(span.start), Math.max(dayOf(span.start), dayOf(span.end - 1))];
    if (allDay)
      return first === last ? `${day(first)}, ${labels.allDay.toLowerCase()}` : labels.span(day(first), day(last));
    const start = `${day(first)}, ${time(span.start)}`;
    return labels.span(start, first === last ? time(span.end) : `${day(dayOf(span.end))}, ${time(span.end)}`);
  };

  return {
    time,
    hour: (hour) => tidy(hours.format(ms(hour * 60))),
    day,
    weekday: (serial) => weekdays.format(ms(serial * DAY)),
    date: (serial) => dates.format(ms(serial * DAY)),
    title: (view, date, days) => {
      if (view === "month") return tidy(months.format(ms(date * DAY)));
      const [first, last] = [days[0], days[days.length - 1]].map((serial) => ms(serial * DAY));
      if (first === last) return tidy(whole.format(first));
      // The months' names are cut where there are two of them, so that it stays a title.
      const oneMonth = months.format(first) === months.format(last);
      return range(oneMonth ? stretch : cut, first, last);
    },
    brief: (span, allDay) => {
      if (!allDay) return `${time(span.start)}–${time(span.end)}`;
      return range(short, ms(span.start), ms(span.end - DAY));
    },
    held: (span, allDay) => {
      const last = allDay ? span.end - DAY : Math.max(span.start, span.end - 1);
      const days = range(short, ms(span.start), ms(last));
      return allDay ? days : `${days}, ${time(span.start)}`;
    },
    stay: ({ start, end }, allDay) => {
      if (allDay) return range(short, ms(start), ms(end - DAY));
      return [start, end].map((stamp) => `${tidy(short.format(ms(stamp)))}, ${time(stamp)}`).join(" – ");
    },
    when,
    name: ({ event, start, end, allDay }) =>
      [event.title, when({ start, end }, allDay), event.note].filter(Boolean).join(", "),
  };
}

/** The weekdays' names before any date is known. 4 January 1970 was a Sunday. */
export const weekdayNames = (words: TimeWords, weekdays: readonly number[], weekStart: number): string[] =>
  Array.from({ length: 7 }, (_, i) => 3 + ((weekStart + i) % 7))
    .filter((serial) => weekdays.includes(weekdayOfSerial(serial)))
    .map(words.weekday);
