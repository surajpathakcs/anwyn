// The keys, as in any spreadsheet.
import { useRef, type KeyboardEvent } from "react";
import { cellAt, edgeFrom, everything, isMany, rectOf, stretch, through, wholeColumns, wholeRows } from "./range";
import type { Editor } from "./use-editor";
import type { Grid } from "./use-grid";
import type { Verbs } from "./use-verbs";
import type { Widths } from "./use-widths";
import { isEmpty } from "./values";

const isRtl = (el: Element | null): boolean => el !== null && getComputedStyle(el).direction === "rtl";
const clampTo = (at: number, count: number): number => Math.min(count - 1, Math.max(0, at));

export function useKeys<Row>(grid: Grid<Row>, verbs: Verbs, editor: Editor, widths: Widths, page: () => number) {
  const { now, select, current, valueAt, setSaid, setDash } = grid;
  /** Tab walks the cells once they're in use. Before that, and after Escape, it goes on to what's next on the page. */
  const engaged = useRef(false);
  /** Where a run of Tabs began, for Enter to go back to. */
  const began = useRef<number | null>(null);

  const go = (row: number, col: number): void => {
    const { rows, columns } = now.current;
    select(cellAt(clampTo(row, rows.length), clampTo(col, columns.length)));
  };
  const step = (down: number, across: number): void => go(current().row.at + down, current().col.at + across);
  const extend = (row: number, col: number): void => {
    const { rows, columns, say } = now.current;
    const to = stretch(current(), clampTo(row, rows.length), clampTo(col, columns.length));
    const rect = rectOf(to);
    select(to);
    setSaid({ text: say.selected(rect.bottom - rect.top + 1, rect.right - rect.left + 1), loud: false });
  };

  /** Tab and Enter: through what's selected, or on to the next. False at the very end. */
  const onwards = (across: boolean, back: boolean): boolean => {
    const { rows, columns } = now.current;
    const range = current();
    if (isMany(rectOf(range))) {
      select(through(range, across, back));
      return true;
    }
    const by = back ? -1 : 1;
    const { row, col } = { row: range.row.at, col: range.col.at };
    if (!across) {
      go(row + by, began.current ?? col);
      began.current = null;
      return true;
    }
    const next = row * columns.length + col + by;
    if (next < 0 || next >= rows.length * columns.length) return false;
    began.current ??= col;
    go(Math.floor(next / columns.length), next % columns.length);
    return true;
  };

  /** True if the key was one of ours. */
  const whileEditing = (event: KeyboardEvent): boolean => {
    const { key, shiftKey, altKey } = event;
    const { editing } = now.current;
    if (!editing) return false;
    const options = editor.listed();
    const field = event.target as HTMLTextAreaElement;
    if (key === "Escape") {
      editor.cancel();
      return true;
    }
    if (key === "Enter" && altKey && !options) {
      const { selectionStart, selectionEnd, value } = field;
      editor.type(`${value.slice(0, selectionStart)}\n${value.slice(selectionEnd)}`);
      requestAnimationFrame(() => field.setSelectionRange(selectionStart + 1, selectionStart + 1));
      return true;
    }
    if (key === "Enter" || key === "Tab") {
      const all = key === "Enter" && (event.ctrlKey || event.metaKey);
      if (editor.finish(all) && !all) onwards(key === "Tab", shiftKey);
      return true;
    }
    if (options && (key === "ArrowDown" || key === "ArrowUp")) {
      const { length } = options;
      if (length > 0)
        editor.pick((editing.pick + (key === "ArrowDown" ? 1 : length - (editing.pick < 0 ? 0 : 1))) % length);
      return true;
    }
    if (!editing.over || options || shiftKey || altKey || event.ctrlKey || event.metaKey) return false;
    const side = isRtl(field) ? -1 : 1;
    const ways = { ArrowDown: [1, 0], ArrowUp: [-1, 0], ArrowRight: [0, side], ArrowLeft: [0, -side] };
    if (!(key in ways)) return false;
    const [down, across] = ways[key as keyof typeof ways];
    if (editor.finish()) step(down, across);
    return true;
  };

  const move = (event: KeyboardEvent, command: boolean): boolean => {
    const { key, shiftKey, altKey } = event;
    const { rows, columns } = now.current;
    const range = current();
    const { row, col } = shiftKey
      ? { row: range.row.head, col: range.col.head }
      : { row: range.row.at, col: range.col.at };
    const side = isRtl(grid.scroller.current) ? -1 : 1;
    const to = shiftKey ? extend : go;
    const down = (by: 1 | -1): void =>
      to(command ? edgeFrom(row, by, rows.length, (i) => !isEmpty(valueAt(i, range.col.at))) : row + by, col);
    const across = (by: number): void => {
      if (altKey && shiftKey) widths.nudge(range, by);
      else if (!altKey)
        to(
          row,
          command
            ? edgeFrom(col, by > 0 ? 1 : -1, columns.length, (i) => !isEmpty(valueAt(range.row.at, i)))
            : col + by,
        );
    };
    const ways: Partial<Record<string, () => void>> = {
      ArrowDown: () => (altKey ? editor.start() : down(1)),
      ArrowUp: () => down(-1),
      ArrowRight: () => across(side),
      ArrowLeft: () => across(-side),
      Home: () => to(command ? 0 : row, 0),
      End: () => to(command ? rows.length - 1 : row, columns.length - 1),
      PageDown: () => to(row + page(), col),
      PageUp: () => to(row - page(), col),
    };
    const way = ways[key];
    // The browser's own way back.
    if (!way || (altKey && !shiftKey && key !== "ArrowDown")) return false;
    began.current = null;
    way();
    return true;
  };

  const atRest = (event: KeyboardEvent): boolean => {
    const { key, shiftKey, altKey } = event;
    const command = (event.ctrlKey || event.metaKey) && !altKey;
    const { rows, columns, say } = now.current;
    const range = current();
    const rect = rectOf(range);
    if (key === "Tab") {
      if (!engaged.current || onwards(true, shiftKey)) return engaged.current;
      return false;
    }
    if (key === "Escape") {
      const had = editor.forget() || grid.dash !== null || engaged.current;
      setDash(null);
      engaged.current = false;
      return had;
    }
    if (["Shift", "Control", "Alt", "Meta"].includes(key)) return false;
    engaged.current = true;
    if (move(event, command)) return true;
    if (key === "Enter" && altKey && shiftKey) widths.fit(range);
    else if (key === "Enter" && isMany(rect)) onwards(false, shiftKey);
    else if (key === "Enter" || key === "F2") editor.start();
    else if (key === "Delete" || key === "Backspace") verbs.clear();
    else if (key === " " && command) select(wholeColumns(rows.length, rect.left, rect.right), false);
    else if (key === " " && shiftKey) select(wholeRows(range, columns.length), false);
    else if (key === " " && columns[range.col.at].kind === "check") verbs.tick();
    else if (command) {
      const letter = key.toLowerCase();
      if (letter === "a") {
        select(everything(rows.length, columns.length, range), false);
        setSaid({ text: say.selected(rows.length, columns.length), loud: false });
      } else if (letter === "z") verbs.travel(shiftKey ? "redo" : "undo");
      else if (letter === "y") verbs.travel("redo");
      else if (letter === "d" && rect.bottom > rect.top) verbs.fill({ ...rect, bottom: rect.top }, rect, false);
      else if (letter === "r" && rect.right > rect.left) verbs.fill({ ...rect, right: rect.left }, rect, false);
      else return false;
    } else {
      // Anything else is typed into the field that waits in the cell. One that can't be changed says so.
      if (key.length === 1 && !event.ctrlKey && !event.metaKey && !grid.open(range.row.at, range.col.at)) {
        verbs.nod(say.locked);
        return true;
      }
      return false;
    }
    return true;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const { target, nativeEvent } = event;
    // What an app draws in a cell has its own keys, and so has whatever is composing a word.
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- Safari ends a composition with an Enter that only this tells apart
    if (event.defaultPrevented || nativeEvent.isComposing || nativeEvent.keyCode === 229) return;
    if (target !== event.currentTarget && !(target as Element).hasAttribute("data-focus")) return;
    if (now.current.rows.length === 0 || now.current.columns.length === 0) return;
    if (now.current.editing ? !whileEditing(event) : !atRest(event)) return;
    event.preventDefault();
    event.stopPropagation();
  };

  const engage = (on: boolean): void => {
    engaged.current = on;
  };
  return { onKeyDown, engage, onwards };
}
export type Keys = ReturnType<typeof useKeys>;
