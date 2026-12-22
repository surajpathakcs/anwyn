// Moving things in a list, and where a dragged one would land. Pure.

export interface Slot {
  top: number;
  height: number;
}

export function moved<T>(list: readonly T[], from: number, to: number): T[] {
  const out = [...list];
  out.splice(to, 0, ...out.splice(from, 1));
  return out;
}

export function inserted<T>(list: readonly T[], at: number, item: T): T[] {
  const out = [...list];
  out.splice(Math.min(at, out.length), 0, item);
  return out;
}

/** The place an item from `from` takes when it's been dragged `by` pixels: past every item whose middle it has crossed. */
export function landing(slots: readonly Slot[], from: number, by: number): number {
  const { top, height } = slots[from];
  const upper = top + by;
  const lower = upper + height;
  let to = from;
  while (to > 0 && upper < slots[to - 1].top + slots[to - 1].height / 2) to--;
  if (to < from) return to;
  while (to < slots.length - 1 && lower > slots[to + 1].top + slots[to + 1].height / 2) to++;
  return to;
}

/** How far item `i` steps aside while the one from `from` hangs over `to`. */
export function aside(slots: readonly Slot[], i: number, from: number, to: number): number {
  if (i === from) return 0;
  const room = slots[from].height + gapOf(slots);
  if (from < to && i > from && i <= to) return -room;
  if (to < from && i >= to && i < from) return room;
  return 0;
}

const gapOf = (slots: readonly Slot[]): number =>
  slots.length > 1 ? slots[1].top - slots[0].top - slots[0].height : 0;
