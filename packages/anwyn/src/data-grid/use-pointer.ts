// Mouse and finger: selecting, stretching a selection by its handles, filling from its corner, and pulling columns.
import { useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { flushSync } from "react-dom";
import { useFollow } from "../internal/use-follow";
import { between, cellAt, holds, rectOf, stretch, wholeColumns } from "./range";
import { useDrag } from "./use-drag";
import type { Editor } from "./use-editor";
import { useFill } from "./use-fill";
import type { Grid } from "./use-grid";
import type { Keys } from "./use-keys";
import type { Verbs } from "./use-verbs";
import type { View } from "./use-view";
import type { Widths } from "./use-widths";

const closest = (target: EventTarget, selector: string): HTMLElement | null =>
  (target as Element).closest<HTMLElement>(selector);
/** Something of the app's own in a cell, which does what it does. */
const isTheirs = (target: EventTarget): boolean => {
  const own = closest(target, "a[href], button, input, select, textarea, label");
  return own !== null && !own.hasAttribute("data-focus");
};

interface Parts {
  verbs: Verbs;
  editor: Editor;
  keys: Keys;
  view: View;
  widths: Widths;
}

export function usePointer<Row>(grid: Grid<Row>, { verbs, editor, keys, view, widths }: Parts) {
  const { now, select, current } = grid;
  const follow = useFollow();
  const drag = useDrag(grid, view);
  const fill = useFill(grid, verbs, drag);
  const last = useRef("mouse");
  const [touch, setTouch] = useState(false);

  const pull = (event: PointerEvent, col: number): void => {
    const from = widths.sizeOf(col);
    const start = event.clientX;
    const side = getComputedStyle(event.currentTarget).direction === "rtl" ? -1 : 1;
    let to: number | null = null;
    follow(
      event.pointerId,
      (next) => {
        to = from + (next.clientX - start) * side * widths.unit();
        widths.drag(col, to, false);
      },
      (_, cancelled) => {
        if (to !== null) widths.drag(col, cancelled ? from : to, true);
      },
    );
  };

  /** A press on a cell or a header, by whatever pointer. False if what was being typed can't be left. */
  const choose = (row: number | null, col: number, extend: boolean): boolean => {
    grid.keep(true);
    keys.engage(true);
    if (!editor.finish()) {
      verbs.field()?.focus({ preventScroll: true });
      return false;
    }
    const range = current();
    if (row === null) select(wholeColumns(now.current.rows.length, extend ? range.col.anchor : col, col), false);
    else select(extend ? stretch(range, row, col) : cellAt(row, col));
    return true;
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>): void => {
    const { target, pointerType, button } = event;
    last.current = pointerType;
    setTouch(pointerType !== "mouse");
    if (now.current.rows.length === 0) return;
    const grip = closest(target, "[data-grip]");
    const handle = closest(target, "[data-handle]")?.dataset.handle;
    if (button === 0 && grip) {
      pull(event, Number(grip.dataset.grip));
      return;
    }
    if (button === 0 && handle) {
      // The handle goes with its cell, which may be drawn anew: the grid stays.
      if ("setPointerCapture" in event.currentTarget) event.currentTarget.setPointerCapture(event.pointerId);
      if (handle === "fill") {
        fill.byDrag(event);
        return;
      }
      const { top, left, bottom, right } = rectOf(current());
      const range = handle === "start" ? between(bottom, right, top, left) : between(top, left, bottom, right);
      let begun = false;
      drag(event, (row, col) => {
        // From the first move on it's the selection itself, which goes with its rows.
        select(stretch(begun ? current() : range, row, col), false);
        begun = true;
      });
      return;
    }
    if (pointerType !== "mouse") return;

    const cell = closest(target, "[data-col]");
    const row = Number(cell?.parentElement?.dataset.row);
    const col = Number(cell?.dataset.col);
    if (button !== 0) {
      // The browser's own menu comes up over the field that waits there, with Copy and Paste in it.
      if (cell && button === 2 && !(grid.rect && holds(grid.rect, row, col))) flushSync(() => choose(row, col, false));
      return;
    }
    const head = closest(target, "[data-head]");
    if (head) choose(null, Number(head.dataset.head), event.shiftKey);
    if (!cell || (now.current.editing && closest(target, "[data-focus]"))) return;
    if (!choose(row, col, event.shiftKey) || isTheirs(target)) return;
    drag(event, (toRow, toCol) => select(stretch(current(), toRow, toCol), false));
  };

  /** The focus goes where we say, and no text is selected by a drag. */
  const onMouseDown = (event: MouseEvent): void => {
    if (isTheirs(event.target) || (now.current.editing && closest(event.target, "[data-focus]"))) return;
    if (closest(event.target, "[data-col], [data-head]")) event.preventDefault();
  };

  /** Opens the cell and brings up the keyboard, which only comes for a field that takes the focus anew. */
  const edit = (): void => {
    flushSync(() => editor.start());
    const field = verbs.field();
    if (!field || !now.current.editing || last.current === "mouse") return;
    grid.scroller.current?.focus({ preventScroll: true });
    field.focus({ preventScroll: true });
  };

  const onClick = (event: MouseEvent): void => {
    const { target } = event;
    if (closest(target, "[data-grip], [data-handle]") || isTheirs(target)) return;
    const cell = closest(target, "[data-col]");
    const [row, col] = [Number(cell?.parentElement?.dataset.row), Number(cell?.dataset.col)];
    const box = closest(target, "[data-box]") !== null;
    if (last.current === "mouse") {
      if (box && !event.shiftKey && grid.open(row, col)) verbs.tick();
      return;
    }
    const head = closest(target, "[data-head]");
    if (head) choose(null, Number(head.dataset.head), false);
    if (!cell || (now.current.editing && closest(target, "[data-focus]"))) return;
    const range = now.current.range;
    const again = grid.hasKeys() && range?.row.at === row && range.col.at === col;
    if (!choose(row, col, false)) return;
    if (box) verbs.tick();
    else if (again) edit();
  };

  const onDoubleClick = (event: MouseEvent): void => {
    const { target } = event;
    const grip = closest(target, "[data-grip]");
    if (grip) {
      widths.fit(cellAt(0, Number(grip.dataset.grip)));
      return;
    }
    if (closest(target, "[data-handle='fill']")) {
      fill.toEnd();
      return;
    }
    if (last.current !== "mouse" || isTheirs(target) || closest(target, "[data-box]")) return;
    if (closest(target, "[data-col]") && !now.current.editing) editor.start();
  };

  return { onPointerDown, onMouseDown, onClick, onDoubleClick, edit, touch, filling: fill.filling };
}
