// What is selected, as places along the rows and along the columns. Pure.

/** One way across the grid: from where it was started, to where it was drawn, and the cell in it that has the keys. */
export interface Line {
  anchor: number;
  head: number;
  at: number;
  /** All there is of it, whatever is added later. */
  all?: true;
}

export interface Range {
  row: Line;
  col: Line;
}

/** Its edges, all of them included. */
export interface Rect {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

const one = (at: number): Line => ({ anchor: at, head: at, at });
const whole = (count: number, at = 0): Line => ({ anchor: 0, head: count - 1, at, all: true });

export const cellAt = (row: number, col: number): Range => ({ row: one(row), col: one(col) });
export const wholeColumns = (rows: number, from: number, to = from): Range => ({
  row: whole(rows),
  col: { anchor: from, head: to, at: from },
});
export const wholeRows = ({ row }: Range, columns: number): Range => ({ row, col: whole(columns) });
export const everything = (rows: number, columns: number, { row, col }: Range = cellAt(0, 0)): Range => ({
  row: whole(rows, row.at),
  col: whole(columns, col.at),
});
export const between = (top: number, left: number, bottom: number, right: number): Range => ({
  row: { anchor: top, head: bottom, at: top },
  col: { anchor: left, head: right, at: left },
});

/** Draws it out from where it was started. */
export const stretch = ({ row, col }: Range, toRow: number, toCol: number): Range => ({
  row: { anchor: row.anchor, head: toRow, at: row.at, ...(row.all && toRow === row.head ? { all: true } : null) },
  col: { anchor: col.anchor, head: toCol, at: col.at, ...(col.all && toCol === col.head ? { all: true } : null) },
});

export const rectOf = ({ row, col }: Range): Rect => ({
  top: Math.min(row.anchor, row.head),
  bottom: Math.max(row.anchor, row.head),
  left: Math.min(col.anchor, col.head),
  right: Math.max(col.anchor, col.head),
});

export const heightOf = (rect: Rect): number => rect.bottom - rect.top + 1;
export const widthOf = (rect: Rect): number => rect.right - rect.left + 1;
export const isMany = (rect: Rect): boolean => rect.top !== rect.bottom || rect.left !== rect.right;
export const holds = (rect: Rect, row: number, col: number): boolean =>
  row >= rect.top && row <= rect.bottom && col >= rect.left && col <= rect.right;

/** What a row draws of a block: from which column to which, and whether it's the first or last row of it. */
export const edgesIn = (row: number, box: Rect | null): [number, number, boolean, boolean] =>
  box && row >= box.top && row <= box.bottom
    ? [box.left, box.right, row === box.top, row === box.bottom]
    : [-1, -2, false, false];

/** The next cell within the selection, line by line and round again: across for Tab, down for Enter. */
export function through(range: Range, across: boolean, back: boolean): Range {
  const rect = rectOf(range);
  const [high, wide] = [heightOf(rect), widthOf(rect)];
  const [row, col] = [range.row.at - rect.top, range.col.at - rect.left];
  const count = high * wide;
  const now = across ? row * wide + col : col * high + row;
  const next = (now + (back ? count - 1 : 1)) % count;
  const at = across
    ? { row: Math.floor(next / wide), col: next % wide }
    : { row: next % high, col: Math.floor(next / high) };
  return { row: { ...range.row, at: rect.top + at.row }, col: { ...range.col, at: rect.left + at.col } };
}

/**
 * Where Ctrl with an arrow goes: to the last of an unbroken run, or over a gap to the next that holds something, or
 * else to the end.
 */
export function edgeFrom(at: number, step: 1 | -1, count: number, filled: (i: number) => boolean): number {
  const last = step > 0 ? count - 1 : 0;
  if (at === last) return at;
  let i = at + step;
  if (filled(at) && filled(i)) {
    while (i !== last && filled(i + step)) i += step;
    return i;
  }
  while (i !== last && !filled(i)) i += step;
  return i;
}

/** Where these stand now, first and last. Null if one is gone, or others have come between them. */
export function runOf(names: readonly string[], index: ReadonlyMap<string, number>): [number, number] | null {
  const first = names.length > 0 ? index.get(names[0]) : undefined;
  if (first === undefined || names.some((name, i) => index.get(name) !== first + i)) return null;
  return [first, first + names.length - 1];
}

/**
 * The same things selected after they've changed places. If others have come between them it's only the cell with the
 * keys, or the next act would change what nobody chose.
 */
export function carryLine(line: Line, before: readonly string[], after: ReadonlyMap<string, number>): Line {
  const count = after.size;
  const placeOf = (i: number): number | undefined => (i in before ? after.get(before[i]) : undefined);
  let at = placeOf(line.at);
  // Gone: the one that now stands there, or the last before it.
  for (let i = line.at + 1; at === undefined && i < before.length; i++) at = placeOf(i);
  for (let i = line.at - 1; at === undefined && i >= 0; i--) at = placeOf(i);
  at ??= Math.min(line.at, count - 1);
  if (line.all) return { ...whole(count), at };

  const from = Math.min(line.anchor, line.head);
  const to = Math.max(line.anchor, line.head);
  let [first, last, left] = [Infinity, -1, 0];
  for (let i = from; i <= to; i++) {
    const place = placeOf(i);
    if (place === undefined) continue;
    first = Math.min(first, place);
    last = Math.max(last, place);
    left++;
  }
  if (left === 0 || last - first + 1 !== left) return one(at);
  const [anchor, head] = line.anchor <= line.head ? [first, last] : [last, first];
  return { anchor, head, at: Math.min(last, Math.max(first, at)) };
}
