// Where a carried card would land, where a card is, and how one flies home. Pure.

export interface Place {
  column: number;
  index: number;
}

export interface Lane {
  /** The column's sides, in the window. */
  left: number;
  right: number;
  /** Where the top of what it scrolls is, in the window. */
  origin: number;
  /** For each place a card could take, the top it would have there: one more than the cards without it. */
  tops: readonly number[];
}

/** Each possible top in a column, from the heights of the cards that stay in it. */
export function topsOf(first: number, heights: readonly number[], gap: number): number[] {
  const tops = [first];
  for (const height of heights) tops.push(tops[tops.length - 1] + height + gap);
  return tops;
}

const away = (lane: Lane, x: number): number => Math.max(lane.left - x, x - lane.right, 0);

/**
 * The column nearest the card's middle, and there the place whose own middle would be nearest to it. Judged against
 * the places, not the cards as drawn, so that making room never changes the answer.
 */
export function landing(lanes: readonly Lane[], x: number, y: number, height: number): Place | null {
  let column = -1;
  for (let i = 0; i < lanes.length; i++) if (column < 0 || away(lanes[i], x) < away(lanes[column], x)) column = i;
  if (column < 0) return null;
  const { origin, tops } = lanes[column];
  const top = y - origin - height / 2;
  let index = 0;
  for (let i = 1; i < tops.length; i++) if (Math.abs(tops[i] - top) < Math.abs(tops[index] - top)) index = i;
  return { column, index };
}

interface Stack<T> {
  cards: readonly T[];
}

export function find<T>(columns: readonly Stack<T>[], key: string, keyOf: (card: T) => string): Place | null {
  for (let column = 0; column < columns.length; column++) {
    const index = columns[column].cards.findIndex((card) => keyOf(card) === key);
    if (index >= 0) return { column, index };
  }
  return null;
}

/** New columns with the card at `from` taken out and put in at `to`. Untouched columns stay the same objects. */
export function moved<T, C extends Stack<T>>(columns: readonly C[], from: Place, to: Place): C[] {
  const card = columns[from.column].cards[from.index];
  const out = [...columns];
  const left = out[from.column].cards.filter((_, i) => i !== from.index);
  out[from.column] = { ...out[from.column], cards: left };
  const cards = [...out[to.column].cards];
  cards.splice(to.index, 0, card);
  out[to.column] = { ...out[to.column], cards };
  return out;
}

/** The place an arrow key asks for, or null at an edge. `across` is -1 or 1 column, `down` -1 or 1 place. */
export function step<T>(columns: readonly Stack<T>[], at: Place, across: number, down: number): Place | null {
  const column = at.column + across;
  if (column < 0 || column >= columns.length) return null;
  const room = columns[column].cards.length - (across === 0 ? 1 : 0);
  const index = across === 0 ? at.index + down : Math.min(at.index, room);
  return index < 0 || index > room ? null : { column, index };
}

/** How stiff the flight home is: there in about 320 ms. */
const PULL = 22;

/** How far is still to go `t` seconds after letting go `from` px away at `speed` px/s. Critically damped. */
export const remaining = (from: number, speed: number, t: number): number =>
  (from + (speed + PULL * from) * t) * Math.exp(-PULL * t);
