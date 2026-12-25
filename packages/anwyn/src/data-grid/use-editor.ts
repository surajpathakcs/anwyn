// Typing in a cell: opening it, reading what was typed, and putting it in or back.
import { localToday } from "../internal/day-context";
import type { Column } from "./columns";
import { rectOf } from "./range";
import { choicesFor, type Read } from "./read";
import type { GridOption } from "./types";
import type { Editing, Grid } from "./use-grid";
import type { Verbs } from "./use-verbs";

/** The choices listed for the cell that's open: all of them, until something is typed. */
export function optionsFor<Row>(
  columns: readonly Column<Row>[],
  editing: Editing | null,
): readonly GridOption[] | null {
  const column = columns.find((one) => one.id === editing?.column);
  if (!editing || column?.kind !== "choice") return null;
  return choicesFor(column.options, editing.typed ? editing.text : "");
}

export type Editor = ReturnType<typeof editorOf>;

export function editorOf<Row>(grid: Grid<Row>, verbs: Verbs) {
  const { now, saves, setEditing, setSaid, setDash, current, open, valueAt } = grid;

  /** Opens the cell with the keys. `text` types over what's there. */
  const start = (text?: string): void => {
    const { row, col } = { row: current().row.at, col: current().col.at };
    const { columns, reader, say, marks } = now.current;
    if (!open(row, col)) {
      // A link or a button in a cell that can't be typed in is what Enter is for.
      const inner = verbs.field()?.parentElement?.querySelector<HTMLElement>("a[href], button");
      if (inner && text === undefined) inner.click();
      else verbs.nod(say.locked);
      return;
    }
    const column = columns[col];
    if (column.kind === "check") {
      verbs.tick();
      return;
    }
    const name = verbs.nameOf(row, col);
    const refused = marks.get(name.key)?.[name.column]?.refused;
    const value = refused ? refused.value : valueAt(row, col);
    const own = refused?.text ?? reader.write(value, column);
    setDash(null);
    setEditing({
      ...name,
      text: text ?? own,
      start: refused ? null : own,
      over: text !== undefined,
      pick:
        text === undefined
          ? column.options.findIndex((option) => option.value === value)
          : choicesFor(column.options, text).length > 0
            ? 0
            : -1,
      touched: text !== undefined,
      typed: text !== undefined,
    });
  };

  const type = (text: string): void => {
    const { editing, columns } = now.current;
    if (!editing) {
      start(text);
      return;
    }
    const options = columns.find((column) => column.id === editing.column)?.options ?? [];
    const pick = text.trim() !== "" && choicesFor(options, text).length > 0 ? 0 : -1;
    setEditing({ ...editing, text, pick, touched: true, typed: true, reason: undefined });
  };

  const listed = (): readonly GridOption[] | null => optionsFor(now.current.columns, now.current.editing);
  const pick = (index: number): void => {
    const { editing } = now.current;
    if (editing) setEditing({ ...editing, pick: index, touched: true, reason: undefined });
  };

  const cancel = (): void => {
    now.current = { ...now.current, editing: null };
    setEditing(null);
  };

  /** Puts in what was typed, in every selected cell if `all`. False if it can't go in, and then it stays open. */
  const finish = (all = false, choice?: number): boolean => {
    const { editing, columns, places, reader } = now.current;
    if (!editing) return true;
    const row = places.index.get(editing.key);
    const col = columns.findIndex((column) => column.id === editing.column);
    // Its rows are away for a moment: it waits for them.
    if (row === undefined || col < 0) return true;
    const picked = choice ?? editing.pick;
    // What it opened with is only no change if the cell still holds it.
    const still = (): boolean =>
      columns[col].kind !== "choice" &&
      editing.text === editing.start &&
      reader.write(valueAt(row, col), columns[col]) === editing.start;
    if (!all && choice === undefined && editing.start !== null && (!editing.touched || still())) {
      cancel();
      return true;
    }
    const options = listed();
    const got: Read =
      options && picked >= 0 && picked < options.length
        ? { value: options[picked].value }
        : reader.read(editing.text, columns[col], localToday());
    const reason = got.reason ?? (open(row, col) ? verbs.wrong(got.value, row, col) : now.current.say.locked);
    if (reason !== undefined || got.reason !== undefined) {
      setEditing({ ...editing, reason });
      verbs.nod(reason ?? "");
      setSaid({ text: reason ?? "", loud: false });
      return false;
    }
    cancel();
    if (!all) {
      verbs.put([{ row, col, to: got.value }]);
      return true;
    }
    const { top, bottom, left, right } = rectOf(current());
    const cells = [];
    for (let r = top; r <= bottom; r++)
      for (let c = left; c <= right; c++) {
        const same = columns[c].kind === columns[col].kind;
        if (open(r, c) && (same || columns[c].kind === "text"))
          cells.push({ row: r, col: c, to: same ? got.value : reader.write(got.value, columns[col]) });
      }
    verbs.put(cells);
    return true;
  };

  /** Lets go of what was refused in the selected cells. */
  const forget = (): boolean => {
    const { marks, places, columns } = now.current;
    const rect = rectOf(current());
    const cells: { key: string; column: string }[] = [];
    for (const [key, row] of marks) {
      const at = places.index.get(key) ?? -1;
      if (at < rect.top || at > rect.bottom) continue;
      for (const { id } of columns.slice(rect.left, rect.right + 1))
        if (row[id]?.refused) cells.push({ key, column: id });
    }
    if (cells.length > 0) saves.forget(cells);
    return cells.length > 0;
  };

  return { start, type, listed, pick, cancel, finish, forget };
}
