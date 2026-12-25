// What can be done to the selected cells: each is one act, to be undone as one.
import { localToday } from "../internal/day-context";
import { refuse } from "../internal/refuse";
import { between, cellAt, heightOf, rectOf, widthOf, type Rect } from "./range";
import { nothing } from "./read";
import type { Aim } from "./acts";
import type { Refusal } from "./cell";
import { goOn } from "./series";
import { fromTsv, laid, toHtml, toTsv } from "./tsv";
import type { GridValue } from "./types";
import type { Grid } from "./use-grid";

export type Verbs = ReturnType<typeof verbsOf>;

export function verbsOf<Row>(grid: Grid<Row>) {
  const { now, saves, select, setSaid, setDash, valueAt, open, current } = grid;
  const today = localToday;
  const field = (): HTMLElement | null => grid.scroller.current?.querySelector<HTMLElement>("[data-focus]") ?? null;

  /** What's wrong with a value here, if anything. */
  const wrong = (value: GridValue, row: number, col: number): string | undefined => {
    const { columns, rows } = now.current;
    return columns[col].source.check?.(value, rows[row]);
  };
  const nameOf = (row: number, col: number) => ({
    key: now.current.places.keys[row],
    column: now.current.columns[col].id,
  });
  const each = (rect: Rect, act: (row: number, col: number) => void): void => {
    for (let row = rect.top; row <= rect.bottom; row++)
      for (let col = rect.left; col <= rect.right; col++) act(row, col);
  };

  /** Puts in what may go in, and marks the rest with the reason. Gives how many went. */
  const put = (cells: Iterable<{ row: number; col: number; to: GridValue }>): { done: number; reasons: string[] } => {
    const aims: Aim[] = [];
    const refused: ({ key: string; column: string } & Refusal)[] = [];
    for (const { row, col, to } of cells) {
      const reason = wrong(to, row, col);
      if (reason) refused.push({ ...nameOf(row, col), value: to, reason });
      else aims.push({ ...nameOf(row, col), to });
    }
    setDash(null);
    saves.commit(aims);
    if (refused.length > 0) saves.refuse(refused);
    return { done: aims.length, reasons: refused.map((one) => one.reason) };
  };
  const tell = (parts: (string | false)[], loud: boolean): void =>
    setSaid({ text: parts.filter(Boolean).join(". "), loud });

  /** Shakes its head and says why. */
  const nod = (why: string): void => {
    refuse(field());
    setSaid({ text: why, loud: true });
  };

  const clear = (): void => {
    const cells: { row: number; col: number; to: GridValue }[] = [];
    each(rectOf(current()), (row, col) => {
      if (open(row, col)) cells.push({ row, col, to: nothing(now.current.columns[col].kind) });
    });
    if (cells.length === 0) {
      nod(now.current.say.locked);
      return;
    }
    const { done, reasons } = put(cells);
    tell([done > 0 && now.current.say.cleared(done), ...reasons.slice(0, 1)], reasons.length > 0);
  };

  const copy = (): { text: string; html: string } => {
    const { columns, reader, say } = now.current;
    const rect = rectOf(current());
    const rows: string[][] = [];
    each(rect, (row, col) => {
      if (col === rect.left) rows.push([]);
      rows[rows.length - 1].push(reader.copy(valueAt(row, col), columns[col]));
    });
    setDash(rect);
    setSaid({ text: say.copied(heightOf(rect) * widthOf(rect)), loud: false });
    const asText = columns.slice(rect.left, rect.right + 1).map((column) => column.kind === "text");
    return { text: toTsv(rows), html: toHtml(rows, asText) };
  };

  const paste = (text: string): void => {
    const { rows, columns, reader, say } = now.current;
    if (text === "" || rows.length === 0) return;
    const block = fromTsv(text);
    const wide = block.reduce((most, row) => Math.max(most, row.length), 1);
    const over = laid({ rows: block.length, cols: wide }, rectOf(current()), {
      rows: rows.length,
      cols: columns.length,
    });
    const cells: { row: number; col: number; to: GridValue }[] = [];
    const unread: ({ key: string; column: string } & Refusal)[] = [];
    let passed = 0;
    const rect = { ...over, bottom: over.top + over.rows - 1, right: over.left + over.cols - 1 };
    each(rect, (row, col) => {
      const line = block[(row - over.top) % block.length];
      const from = (col - over.left) % wide;
      // Rows of different lengths leave what's beyond them alone.
      if (from >= line.length) return;
      if (!open(row, col)) {
        if (reader.copy(valueAt(row, col), columns[col]) !== line[from]) passed++;
        return;
      }
      const got = reader.read(line[from], columns[col], today());
      if (got.reason === undefined) cells.push({ row, col, to: got.value });
      else unread.push({ ...nameOf(row, col), value: null, text: line[from], reason: got.reason });
    });
    const { done, reasons } = put(cells);
    if (unread.length > 0) saves.refuse(unread);
    const why = [...unread.map((one) => one.reason), ...reasons];
    const lost = over.lostRows + over.lostCols > 0;
    select(between(rect.top, rect.left, rect.bottom, rect.right), false);
    tell(
      [
        done > 0 && say.pasted(done),
        why.length > 0 && `${say.refused(why.length)}: ${why[0]}`,
        passed > 0 && say.passed(passed),
        lost && say.lost(over.lostRows, over.lostCols),
      ],
      why.length > 0 || passed > 0 || lost,
    );
  };

  /** Fills from one block into another that holds it and is longer one way. Without `series` the first is repeated. */
  const fill = (from: Rect, to: Rect, series = true): void => {
    const cells: { row: number; col: number; to: GridValue }[] = [];
    const down = to.bottom > from.bottom || to.top < from.top;
    const back = to.top < from.top || to.left < from.left;
    const [first, last] = down ? [from.left, from.right] : [from.top, from.bottom];
    const [start, end] = down ? [from.top, from.bottom] : [from.left, from.right];
    const count = down ? heightOf(to) - heightOf(from) : widthOf(to) - widthOf(from);
    for (let line = first; line <= last; line++) {
      const cell = (i: number): [number, number] => (down ? [i, line] : [line, i]);
      const values = Array.from({ length: end - start + 1 }, (_, i) => valueAt(...cell(start + i)));
      const more = series ? goOn(values, count, back) : Array.from({ length: count }, () => values[0]);
      more.forEach((value, i) => {
        const [row, col] = cell(back ? start - 1 - i : end + 1 + i);
        if (!open(row, col)) return;
        // Across, one kind may run into another: it goes by way of text, as a paste does.
        const { reader, columns } = now.current;
        const source = columns[down ? line : start + (i % values.length)];
        if (source.kind === columns[col].kind) cells.push({ row, col, to: value });
        else {
          const got = reader.read(reader.copy(value, source), columns[col], today());
          if (got.reason === undefined) cells.push({ row, col, to: got.value });
        }
      });
    }
    const { done, reasons } = put(cells);
    select(between(to.top, to.left, to.bottom, to.right), false);
    tell([done > 0 && now.current.say.filled(done), ...reasons.slice(0, 1)], reasons.length > 0);
  };

  const travel = (way: "undo" | "redo"): void => {
    const trip = saves[way]();
    if (!trip) return;
    const { places, columns, say } = now.current;
    const { done, left, stopped } = trip;
    if (stopped) {
      nod(say.unreachable);
      return;
    }
    setDash(null);
    const news = left > 0 && say.newer(left);
    if (done.length === 0) {
      tell([news], true);
      return;
    }
    const at = done.map((cell) => ({
      row: places.index.get(cell.key) ?? 0,
      col: columns.findIndex((column) => column.id === cell.column),
    }));
    const edge = (list: number[], pick: (a: number, b: number) => number): number => list.reduce(pick);
    const [rows, cols] = [at.map((one) => one.row), at.map((one) => one.col)];
    const least = (a: number, b: number): number => Math.min(a, b);
    const most = (a: number, b: number): number => Math.max(a, b);
    const all = between(edge(rows, least), edge(cols, least), edge(rows, most), edge(cols, most));
    const rect = rectOf(all);
    select(heightOf(rect) * widthOf(rect) === at.length ? all : cellAt(at[0].row, at[0].col));
    tell([way === "undo" ? say.undone : say.redone, news], left > 0);
  };

  /** Ticks or unticks every box that's selected, by the one with the keys. */
  const tick = (): void => {
    const range = current();
    const to = valueAt(range.row.at, range.col.at) !== true;
    const cells: { row: number; col: number; to: GridValue }[] = [];
    each(rectOf(range), (row, col) => {
      if (now.current.columns[col].kind === "check" && open(row, col)) cells.push({ row, col, to });
    });
    if (cells.length === 0) nod(now.current.say.locked);
    else {
      const { reasons } = put(cells);
      if (reasons.length > 0) nod(reasons[0]);
    }
  };

  return { put, wrong, nod, field, clear, copy, paste, fill, travel, tick, nameOf };
}
