// What waits, how the list is ordered and stacked, and what a time says. Pure: no DOM.
import type { Notice, NotificationsLabels } from "./types";

/** When a notice happened, in ms. One that can't be read goes to the end. */
export function timeOf(at: string | Date): number {
  const time = new Date(at).getTime();
  return Number.isNaN(time) ? 0 : time;
}

export interface Placing {
  /** Where each shown notice stands: the time it had when it was let in. */
  placed: ReadonlyMap<string, number>;
  /** Ids that have come, or come again later, and aren't shown in their new place yet. */
  waiting: ReadonlySet<string>;
}

export const NOTHING: Placing = { placed: new Map(), waiting: new Set() };

/** What's older than all that's known is history, not news. With nothing known, everything is news. */
export function oldestOf(known: ReadonlyMap<string, number>): number {
  let oldest = known.size > 0 ? Infinity : -Infinity;
  for (const time of known.values()) oldest = Math.min(oldest, time);
  return oldest;
}

/**
 * Takes in the items as they are now. While `holding`, newcomers wait, and so does one that has come again with a
 * later time, which keeps its old place. History goes straight in.
 */
export function place(before: Placing, items: readonly Notice[], holding: boolean): Placing {
  const placed = new Map<string, number>();
  const waiting = new Set<string>();
  const oldest = oldestOf(before.placed);
  const wait = holding || before.waiting.size > 0;
  for (const { id, at } of items) {
    const time = timeOf(at);
    const old = before.placed.get(id);
    if (old !== undefined) {
      if (wait && time > old) {
        waiting.add(id);
        placed.set(id, old);
      } else placed.set(id, time);
    } else if (wait && time >= oldest) waiting.add(id);
    else placed.set(id, time);
  }
  // With nothing left to read, there's nothing to keep still.
  return placed.size === 0 && waiting.size > 0 ? place(NOTHING, items, false) : { placed, waiting };
}

export interface Entry {
  notice: Notice;
  time: number;
  /** The earlier ones of its thread. */
  stack: readonly Notice[];
  /** One of those, shown under its newest. */
  under: boolean;
}

/**
 * Newest first, each thread under its newest one. `alone` ids are never stacked, and `open` threads are spread.
 */
export function entries(
  notices: readonly Notice[],
  placed: ReadonlyMap<string, number>,
  open: ReadonlySet<string>,
  alone: ReadonlySet<string>,
): Entry[] {
  const shown = notices
    .filter((notice) => placed.has(notice.id))
    .map((notice) => ({ notice, time: placed.get(notice.id) ?? 0 }))
    .sort((a, b) => b.time - a.time);
  const threads = new Map<string, Notice[]>();
  const heads: Entry[] = [];
  for (const { notice, time } of shown) {
    const group = alone.has(notice.id) ? undefined : notice.group;
    const thread = group === undefined ? undefined : threads.get(group);
    if (thread) {
      thread.push(notice);
      continue;
    }
    const stack: Notice[] = [];
    if (group !== undefined) threads.set(group, stack);
    heads.push({ notice, time, stack, under: false });
  }
  return heads.flatMap((head) =>
    head.notice.group !== undefined && open.has(head.notice.group)
      ? [head, ...head.stack.map((notice) => ({ notice, time: head.time, stack: [], under: true }))]
      : [head],
  );
}

const dayStart = (time: number, utc: boolean): number => {
  const date = new Date(time);
  return utc ? date.setUTCHours(0, 0, 0, 0) : date.setHours(0, 0, 0, 0);
};

/** Today, Yesterday, then the date. With no `now` (on the server) always the date, in UTC. */
export function dayOf(
  time: number,
  now: number | null,
  locale: string,
  labels: NotificationsLabels,
): { key: number; word: string } {
  const key = dayStart(time, now === null);
  if (now !== null) {
    // Rounded, because a day with the clocks changing isn't 24 hours.
    const days = Math.round((dayStart(now, false) - key) / 864e5);
    if (days <= 0) return { key: dayStart(now, false), word: labels.today };
    if (days === 1) return { key, word: labels.yesterday };
  }
  const other = now === null || new Date(now).getFullYear() !== new Date(key).getFullYear();
  const word = new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: other ? "numeric" : undefined,
    timeZone: now === null ? "UTC" : undefined,
  }).format(key);
  return { key, word };
}

/** How long ago for today's, the clock for older ones and on the server. */
export function timeWords(time: number, now: number | null, locale: string): string {
  if (time === 0) return "";
  if (now !== null && dayStart(time, false) >= dayStart(now, false)) {
    const minutes = Math.floor((now - time) / 60000);
    const ago = new Intl.RelativeTimeFormat(locale, { numeric: "auto", style: "short" });
    if (minutes < 1) return ago.format(0, "second");
    return minutes < 60 ? ago.format(-minutes, "minute") : ago.format(-Math.floor(minutes / 60), "hour");
  }
  const zone = now === null ? "UTC" : undefined;
  return new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", timeZone: zone }).format(time);
}

export const exactly = (time: number, now: number | null, locale: string): string =>
  new Intl.DateTimeFormat(locale, {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: now === null ? "UTC" : undefined,
  }).format(time);
