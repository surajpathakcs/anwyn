// Where the arrow keys take the focus: events, empty times and days. Pure.
import type { Segment } from "./lanes";
import type { Bar } from "./spans";
import { DAY } from "./stamps";

/** An empty time every half hour. */
const EVERY = 30;

export interface Stop {
  /** What the element carries as data-stop: "e:" an event, "s:" an empty time, "a:" all day, "d:" a day, "m:" more. */
  key: string;
  /** Minutes since midnight. Below 0 for what lies above the hours. */
  from: number;
  to: number;
}

/** What can be stopped at on each day shown, in the order the down key goes. */
export interface Stops {
  days: readonly number[];
  of: readonly (readonly Stop[])[];
  /** A month: down from the last goes a week on. The days in a week. 0 for hours. */
  across: number;
}

/** A place to go: the day, and the key if it's known, or else the time. */
export interface Aim {
  day: number;
  key?: string;
  at: number;
}

export function hourStops(
  days: readonly number[],
  bars: readonly Bar[],
  hidden: readonly number[],
  segments: readonly Segment[],
  hours: readonly [number, number],
  empties: boolean,
): Stops {
  const above = (key: string): Stop => ({ key, from: -1, to: -1 });
  const stops = days.map((day, column) => {
    const out = bars
      .filter((bar) => bar.from <= column && bar.to >= column)
      .sort((a, b) => a.row - b.row)
      .map((bar) => above(`e:${bar.item.id}`));
    if (hidden[column] > 0) out.push(above(`m:${day}`));
    if (empties) out.push(above(`a:${day}`));
    const here = segments.filter((segment) => segment.column === column);
    const timed = here
      .filter((segment) => segment.leads)
      .map(({ item, from, to }): Stop => ({ key: `e:${item.id}`, from, to }));
    if (empties)
      for (let at = hours[0] * 60; at < hours[1] * 60; at += EVERY)
        if (!here.some(({ from, to }) => from < at + EVERY && to > at))
          timed.push({ key: `s:${day * DAY + at}`, from: at, to: at + EVERY });
    // Ones that begin together stay in the order of their lanes.
    return [...out, ...timed.sort((a, b) => a.from - b.from)];
  });
  return { days, of: stops, across: 0 };
}

export function monthStops(
  weeks: readonly { days: readonly number[]; shown: readonly Bar[]; hidden: readonly number[] }[],
): Stops {
  const seen = new Set<string>();
  const stops = weeks.flatMap(({ days, shown, hidden }) =>
    days.map((day, column) => {
      const out: Stop[] = [{ key: `d:${day}`, from: 0, to: 0 }];
      for (const bar of shown.filter((one) => one.from === column).sort((a, b) => a.row - b.row)) {
        // A bar that carries on into the next week is one event, met once.
        if (seen.has(bar.item.id)) continue;
        seen.add(bar.item.id);
        out.push({ key: `e:${bar.item.id}`, from: 0, to: 0 });
      }
      if (hidden[column] > 0) out.push({ key: `m:${day}`, from: 0, to: 0 });
      return out;
    }),
  );
  return { days: weeks.flatMap((week) => week.days), of: stops, across: weeks[0]?.days.length ?? 7 };
}

const aimAt = (day: number, stop: Stop): Aim => ({ day, key: stop.key, at: stop.from });

/** The stop an aim means, or null when its day isn't shown or holds none. */
export function stopAt(stops: Stops, aim: Aim): Stop | null {
  const here = stops.of[stops.days.indexOf(aim.day)] as readonly Stop[] | undefined;
  if (!here || here.length === 0) return null;
  const known = here.find((stop) => stop.key === aim.key);
  if (known) return known;
  // In a month, one that isn't drawn is among how many more.
  if (stops.across > 0) {
    const more = aim.key?.startsWith("e:") ? here.find((stop) => stop.key.startsWith("m:")) : undefined;
    return more ?? here[0];
  }
  // What has a time is nearer to a time than what lasts all day.
  const timed = here.filter((stop) => stop.from >= 0);
  const covering = here.find((stop) => stop.from <= aim.at && stop.to > aim.at);
  const away = (stop: Stop): number => Math.abs(stop.from - aim.at);
  return covering ?? (timed.length > 0 ? timed : here).reduce((best, stop) => (away(stop) < away(best) ? stop : best));
}

/** The same for an aim that may be out of date: an event is looked for on the other days too. */
export function placeOf(stops: Stops, aim: Aim): Aim | null {
  if (aim.key?.startsWith("e:") && !stops.of[stops.days.indexOf(aim.day)]?.some((stop) => stop.key === aim.key))
    for (const [i, here] of stops.of.entries()) {
      const stop = here.find((one) => one.key === aim.key);
      if (stop) return aimAt(stops.days[i], stop);
    }
  const stop = stopAt(stops, aim);
  return stop && aimAt(aim.day, stop);
}

/** Where Tab first lands: an event of `day` or of the next days, else any, else an empty time at `at`. */
export function firstStop(stops: Stops, day: number, at: number): Aim | null {
  const order = stops.days.map((_, i) => i).sort((a, b) => Number(stops.days[a] < day) - Number(stops.days[b] < day));
  if (stops.across === 0)
    for (const i of order) {
      const event = stops.of[i].find((stop) => stop.key.startsWith("e:"));
      if (event) return { day: stops.days[i], key: event.key, at: event.from };
    }
  const i = order.find((n) => stops.of[n].length > 0);
  if (i === undefined) return null;
  const aim = { day: stops.days[i], at };
  return { ...aim, key: stopAt(stops, aim)?.key };
}

/**
 * Where a key goes from `aim`. Null when it isn't one of ours or there's nowhere to go. A day that isn't shown means
 * the page has to turn first. Down from what lasts all day goes to the `morning` (minutes), not to midnight.
 */
export function moveStop(stops: Stops, aim: Aim, key: string, rtl: boolean, morning = 0): Aim | null {
  const column = stops.days.indexOf(aim.day);
  if (column < 0) return null;
  const here = stops.of[column];
  const index = here.findIndex((stop) => stop.key === aim.key);
  const { across } = stops;

  if (key === "ArrowDown" || key === "ArrowUp") {
    const way = key === "ArrowDown" ? 1 : -1;
    const next = here.at(index + way);
    if (across === 0 && way > 0 && aim.at < 0 && next && next.from >= 0)
      return aimAt(aim.day, stopAt(stops, { day: aim.day, at: morning }) ?? next);
    if (next !== undefined && index + way >= 0) return aimAt(aim.day, next);
    if (across === 0) return null;
    const to = column + way * across;
    if (to < 0 || to >= stops.days.length) return { day: aim.day + way * 7, at: 0 };
    return aimAt(stops.days[to], stops.of[to][way > 0 ? 0 : stops.of[to].length - 1]);
  }
  if (key === "Home" || key === "End") {
    const row = across === 0 ? stops.days.length : across;
    const first = Math.floor(column / row) * row;
    const day = stops.days[key === "Home" ? first : Math.min(first + row, stops.days.length) - 1];
    const stop = stopAt(stops, { day, at: aim.at });
    return stop && aimAt(day, stop);
  }
  if (key !== "ArrowLeft" && key !== "ArrowRight") return null;
  const way = (key === "ArrowRight") === rtl ? -1 : 1;
  for (let to = column + way; to >= 0 && to < stops.days.length; to += way) {
    const there = stops.of[to];
    // Past the rest of a bar that covers several days, and past days with nothing to stop at.
    if (there.length === 0 || (aim.key?.startsWith("e:") && there.some((stop) => stop.key === aim.key))) continue;
    if (across > 0) return aimAt(stops.days[to], there[Math.min(index, there.length - 1)]);
    const stop = aim.at < 0 ? there[0] : stopAt(stops, { day: stops.days[to], at: aim.at });
    return stop && aimAt(stops.days[to], stop);
  }
  return { day: stops.days[way > 0 ? stops.days.length - 1 : 0] + way, at: aim.at };
}
