// Mouse and finger: selecting, stretching a selection by its handles, filling from its corner, and pulling columns.
import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { flushSync } from "react-dom";
import { createNudge } from "../internal/edge-scroll";
import { createLoop, type Loop } from "../internal/loop";
import { clamp } from "../internal/math";
import { useFollow } from "../internal/use-follow";
import { between, cellAt, edgeFrom, holds, rectOf, stretch, wholeColumns, type Rect } from "./range";
import type { Editor } from "./use-editor";
import type { Grid } from "./use-grid";
import type { Keys } from "./use-keys";
import type { Verbs } from "./use-verbs";
import type { View } from "./use-view";
import type { Widths } from "./use-widths";
import { isEmpty } from "./values";

/** Past an edge it scrolls, faster the further out (px/s). A finger can't go past the edge of a phone, so it starts inside. */
const SPEED = 1400;
const INSIDE = { mouse: 4, touch: 44 };

const speedAt = (at: number, start: number, end: number, zone: number): number =>
  (clamp((at - (end - zone)) / 90) - clamp((start + zone - at) / 90)) * SPEED;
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
  const { now, scroller, select, current } = grid;
  const follow = useFollow();
  const loop = useRef<Loop | null>(null);
  const last = useRef("mouse");
  const [touch, setTouch] = useState(false);
  const [filling, setFilling] = useState<Rect | null>(null);
  useEffect(() => () => loop.current?.dispose(), []);

  /** The cell at a point, or the nearest that's in view. */
  const spotAt = (x: number, y: number): { row: number; col: number } => {
    const el = scroller.current;
    const body = el?.querySelector("[data-body]")?.getBoundingClientRect();
    if (!el || !body) return { row: 0, col: 0 };
    const frame = el.getBoundingClientRect();
    const head = el.querySelector("[data-head]")?.getBoundingClientRect().bottom ?? frame.top;
    const within = clamp(y, head + 1, frame.top + el.clientHeight - 1);
    const row = clamp(Math.floor((within - body.top) / view.rowHeight()), 0, now.current.rows.length - 1);
    let [col, least] = [0, Infinity];
    el.querySelectorAll("[data-head]").forEach((cell, i) => {
      const { left, right } = cell.getBoundingClientRect();
      const away = Math.max(left - x, x - right, 0);
      // The pinned ones lie over the others, and come first.
      if (away < least) [col, least] = [i, away];
    });
    return { row, col };
  };

  /** Follows the pointer from cell to cell, scrolling past the edges. */
  const drag = (event: PointerEvent, over: (row: number, col: number) => void, end: (kept: boolean) => void): void => {
    const el = scroller.current;
    if (!el) return;
    const zone = event.pointerType === "mouse" ? INSIDE.mouse : INSIDE.touch;
    const nudge = createNudge();
    let [x, y] = [event.clientX, event.clientY];
    const act = (): void => {
      const { row, col } = spotAt(x, y);
      over(row, col);
    };
    const scroll = (dt: number): boolean => {
      const frame = el.getBoundingClientRect();
      const [across, down] = [speedAt(x, frame.left, frame.right, zone), speedAt(y, frame.top, frame.bottom, zone)];
      const moved = nudge(el, "x", across * dt);
      const went = nudge(el, "y", down * dt) || moved;
      if (went) act();
      return went;
    };
    loop.current?.dispose();
    const own = createLoop({ target: el, step: scroll });
    loop.current = own;
    follow(
      event.pointerId,
      (next) => {
        [x, y] = [next.clientX, next.clientY];
        act();
        own.wake();
      },
      (_, cancelled) => {
        own.dispose();
        end(!cancelled);
      },
    );
  };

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

  const fillFrom = (event: PointerEvent): void => {
    const from = rectOf(current());
    let to: Rect | null = null;
    drag(
      event,
      (row, col) => {
        const down = Math.max(from.top - row, row - from.bottom, 0);
        const across = Math.max(from.left - col, col - from.right, 0);
        // Columns are wider than rows are tall, so one of them is as far as three.
        to =
          down === 0 && across === 0
            ? null
            : down >= across * 3
              ? { ...from, top: Math.min(from.top, row), bottom: Math.max(from.bottom, row) }
              : { ...from, left: Math.min(from.left, col), right: Math.max(from.right, col) };
        setFilling(to);
      },
      (kept) => {
        setFilling(null);
        if (kept && to) verbs.fill(from, to);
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
        fillFrom(event);
        return;
      }
      const { top, left, bottom, right } = rectOf(current());
      const range = handle === "start" ? between(bottom, right, top, left) : between(top, left, bottom, right);
      drag(
        event,
        (row, col) => select(stretch(range, row, col), false),
        () => undefined,
      );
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
    drag(
      event,
      (toRow, toCol) => select(stretch(current(), toRow, toCol), false),
      () => undefined,
    );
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
      const rect = rectOf(current());
      const { rows, columns } = now.current;
      // As far down as the column beside it goes.
      const beside = rect.left > 0 ? rect.left - 1 : rect.right + 1;
      const filled = (row: number): boolean => !isEmpty(grid.valueAt(row, beside));
      if (beside >= columns.length || rect.bottom + 1 >= rows.length || !filled(rect.bottom + 1)) return;
      verbs.fill(rect, { ...rect, bottom: edgeFrom(rect.bottom + 1, 1, rows.length, filled) });
      return;
    }
    if (last.current !== "mouse" || isTheirs(target) || closest(target, "[data-box]")) return;
    if (closest(target, "[data-col]") && !now.current.editing) editor.start();
  };

  return { onPointerDown, onMouseDown, onClick, onDoubleClick, edit, touch, filling };
}
