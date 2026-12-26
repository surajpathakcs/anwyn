// Which rows of a long list are drawn. Pure.

/** Drawn beyond what's seen, so a scroll doesn't meet an empty place. */
const SPARE = 10;
/** The first row drawn moves in steps, so not every pixel of a scroll is a new picture. */
const STEP = 5;

export interface Span {
  from: number;
  /** Not included. */
  to: number;
}

/** The rows to draw for a box of `height` that has been scrolled by `top`. */
export function spanAt(top: number, height: number, row: number, count: number): Span {
  const first = Math.floor(Math.max(0, top) / row);
  const from = Math.max(0, Math.floor((first - SPARE) / STEP) * STEP);
  const seen = Math.ceil(height / row) + 1;
  const to = Math.min(count, from + Math.ceil((seen + 2 * SPARE + STEP) / STEP) * STEP);
  return { from: Math.min(from, Math.max(0, to - 1)), to };
}

export type Piece = { row: number } | { gap: number; at: number };

/** The rows of a span with `kept`, one more that has to stay, and the gaps that stand for all the others. */
export function piecesOf({ from, to }: Span, count: number, kept: number | null): Piece[] {
  const rows = Array.from({ length: Math.max(0, to - from) }, (_, i) => from + i);
  if (kept !== null && kept < count) {
    if (kept < from) rows.unshift(kept);
    else if (kept >= to) rows.push(kept);
  }
  const pieces: Piece[] = [];
  let next = 0;
  for (const row of rows) {
    if (row > next) pieces.push({ gap: row - next, at: next });
    pieces.push({ row });
    next = row + 1;
  }
  if (count > next) pieces.push({ gap: count - next, at: next });
  return pieces;
}
