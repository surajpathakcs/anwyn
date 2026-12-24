// Events of one day that overlap share its width. Pure.
import { DAY, type Span } from "./stamps";
import type { Item } from "./items";

export interface Lane {
  /** Which of the lanes it begins in, from 0. */
  lane: number;
  /** How many it takes: it spreads over the ones beside it that are free. */
  wide: number;
  /** How many there are where it is. */
  lanes: number;
}

const overlap = (a: Span, b: Span): boolean => a.start < b.end && b.start < a.end;

/** A lane for each span, in the order given, which must be the order they begin. Ones that only touch don't overlap. */
export function lanesOf(spans: readonly Span[]): Lane[] {
  const out: Lane[] = [];
  let group: number[] = [];
  let until = -Infinity;

  const close = (): void => {
    const lanes = Math.max(0, ...group.map((i) => out[i].lane + 1));
    for (const i of group) {
      const beside = group.filter((j) => out[j].lane > out[i].lane && overlap(spans[i], spans[j]));
      out[i].lanes = lanes;
      out[i].wide = Math.min(lanes, ...beside.map((j) => out[j].lane)) - out[i].lane;
    }
    group = [];
  };

  spans.forEach((span, i) => {
    if (span.start >= until) close();
    const taken = new Set(group.filter((j) => overlap(spans[j], span)).map((j) => out[j].lane));
    let lane = 0;
    while (taken.has(lane)) lane++;
    out.push({ lane, wide: 1, lanes: 1 });
    group.push(i);
    until = Math.max(until, span.end);
  });
  close();
  return out;
}

/** The part of an event that lies in one day. */
export interface Segment extends Lane {
  item: Item;
  /** The day's place among those shown. */
  column: number;
  /** Minutes since that day's midnight, as drawn: never shorter than can be read. */
  from: number;
  to: number;
  /** The first part shown is the one that's focused and read. */
  leads: boolean;
  /** Whether the event really begins and ends in this part. */
  opens: boolean;
  closes: boolean;
}

/** The parts of the timed events in each of `days`, within `hours`, with the lanes they lie in. */
export function segmentsOf(
  items: readonly Item[],
  days: readonly number[],
  hours: readonly [number, number],
  shortest: number,
): Segment[] {
  const led = new Set<string>();
  return days.flatMap((day, column) => {
    const [open, shut] = [day * DAY + hours[0] * 60, day * DAY + hours[1] * 60];
    const here = items.filter((item) => !item.bar && item.start < shut && Math.max(item.end, item.start + 1) > open);
    const drawn = here.map((item) => {
      const start = Math.min(Math.max(item.start, open), shut - shortest);
      return { start, end: Math.max(start + shortest, Math.min(item.end, shut)) };
    });
    // Raising a late one can put it before another.
    const order = here.map((_, i) => i).sort((a, b) => drawn[a].start - drawn[b].start || a - b);
    const lanes = lanesOf(order.map((i) => drawn[i]));
    return order.map((i, n) => {
      const item = here[i];
      const leads = !led.has(item.id);
      led.add(item.id);
      return {
        ...lanes[n],
        item,
        column,
        from: drawn[i].start - day * DAY,
        to: drawn[i].end - day * DAY,
        leads,
        opens: item.start >= open,
        closes: item.end <= shut,
      };
    });
  });
}

/** The hours to show: those asked for, and any more that an event begins in. */
export function hoursFor(items: readonly Item[], days: readonly number[], asked: readonly [number, number]) {
  let from = Math.min(23, Math.max(0, Math.floor(asked[0])));
  let to = Math.min(24, Math.max(from + 1, Math.ceil(asked[1])));
  const shown = new Set(days);
  for (const item of items) {
    if (item.bar || !shown.has(item.first)) continue;
    const hour = Math.floor((item.start - item.first * DAY) / 60);
    from = Math.min(from, hour);
    to = Math.max(to, hour + 1);
  }
  return [from, to] as const;
}
