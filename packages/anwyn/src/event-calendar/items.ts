// Events as they're given, made into numbers that can be placed. Pure.
import { DAY, dayOf, stampOf, type Span } from "./stamps";
import type { CalendarEvent } from "./types";

export interface Item extends Span {
  id: string;
  event: CalendarEvent;
  allDay: boolean;
  /** Drawn as a bar across days: it lasts all day, or for a day or more. */
  bar: boolean;
  /** The first and the last day it touches, both included. */
  first: number;
  last: number;
}

export const spanOf = (item: Span): Span => ({ start: item.start, end: item.end });

/** One event at a place of its own or at `at`. Null when its times can't be read. */
export function itemOf(event: CalendarEvent, at?: Span): Item | null {
  const start = at?.start ?? stampOf(event.start);
  const given = at?.end ?? stampOf(event.end);
  if (Number.isNaN(start) || Number.isNaN(given)) return null;
  const allDay = !event.start.includes("T");
  const end = allDay ? Math.max(start + DAY, Math.ceil(given / DAY) * DAY) : Math.max(start, given);
  return {
    id: event.id,
    event,
    allDay,
    start,
    end,
    bar: allDay || end - start >= DAY,
    first: dayOf(start),
    // One that ends at midnight doesn't touch the day after.
    last: Math.max(dayOf(start), dayOf(end - 1)),
  };
}

/** In the order they begin, the longer first. */
export const inOrder = (a: Item, b: Item): number =>
  a.start - b.start || b.end - a.end || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

export function itemsOf(events: readonly CalendarEvent[], drafts: ReadonlyMap<string, Span>): Item[] {
  return events
    .map((event) => itemOf(event, drafts.get(event.id)))
    .filter((item) => item !== null)
    .sort(inOrder);
}
