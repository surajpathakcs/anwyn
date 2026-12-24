// The margins of messages that open and close, and the gaps round them, so that nothing jumps when one comes or is
// hidden. Several can move at once, each in its own time, so one hand here does it for everything in a column.
import { marginBeside } from "./margins";
import { gapsBefore, marginPast, marginUnder } from "./spacing";

type Held = "marginTop" | "marginBottom" | "rowGap";

interface Column {
  /** Those that move, with how much of each is there now. */
  moving: Map<Element, () => number>;
  /** What the page itself says, read before anything here is laid over it. */
  own: Map<Element, { top: number; bottom: number }>;
  gap: number;
  holds: Map<Element, Animation>;
  frame: number;
  asked: boolean;
}

const columns = new Map<Element, Column>();

/** Lays a value over the page's own without writing to the element, which belongs to the app. */
function hold(column: Column, el: Element, what: Partial<Record<Held, number>>): void {
  const frame = Object.fromEntries(Object.entries(what).map(([name, size]) => [name, `${size}px`]));
  const held = column.holds.get(el);
  if (held?.effect instanceof KeyframeEffect) {
    held.effect.setKeyframes([frame, frame]);
    return;
  }
  const made = el.animate([frame, frame], { duration: 1, fill: "both" });
  made.pause();
  column.holds.set(el, made);
}

function ownOf(column: Column, el: Element): { top: number; bottom: number } {
  let own = column.own.get(el);
  if (!own) {
    const { marginTop, marginBottom } = getComputedStyle(el);
    own = { top: parseFloat(marginTop) || 0, bottom: parseFloat(marginBottom) || 0 };
    column.own.set(el, own);
  }
  return own;
}

const inColumn = (el: Element): boolean => {
  const { display, position } = getComputedStyle(el);
  return display !== "none" && position !== "absolute" && position !== "fixed";
};

/**
 * A row of a grid can't be less than nothing, so a gap can't be taken back with a margin below it. Instead the grid has
 * no gap for the moment, and each thing in it has one above it.
 */
function drawGrid(column: Column, root: Element, all: Element[], parts: number[]): void {
  const gaps = gapsBefore(parts, column.gap);
  all.forEach((el, i) => {
    const own = ownOf(column, el);
    const part = column.moving.has(el) ? parts[i] : 1;
    hold(column, el, { marginTop: own.top * part + gaps[i], marginBottom: own.bottom * part });
  });
  hold(column, root, { rowGap: 0 });
}

/** Here it can, and only those that move are touched: what's after them may have a margin of `auto`. */
function drawFlex(column: Column, all: Element[], parts: number[]): void {
  const lost = gapsBefore(parts, column.gap).map((gap, i) => (i === 0 ? 0 : column.gap - gap));
  all.forEach((el, i) => {
    if (!column.moving.has(el)) return;
    const own = ownOf(column, el);
    const next = all[i + 1] as Element | undefined;
    hold(column, el, {
      marginTop: own.top * parts[i] - lost[i],
      marginBottom: own.bottom * parts[i] - (next && !column.moving.has(next) ? lost[i + 1] : 0),
    });
  });
}

function drawFlow(column: Column, all: Element[], parts: number[]): void {
  const past = new Map<Element, number>();
  all.forEach((el, i) => {
    if (!column.moving.has(el)) return;
    const own = ownOf(column, el);
    const before = marginBeside(el, "Top", (other) => past.get(other));
    const after = marginBeside(el, "Bottom", (other) =>
      column.moving.has(other) ? ownOf(column, other).top * parts[all.indexOf(other)] : undefined,
    );
    past.set(el, marginPast(own.bottom, parts[i], before));
    hold(column, el, { marginTop: own.top * parts[i], marginBottom: marginUnder(own.bottom, parts[i], before, after) });
  });
}

/** Next to other things in its row, it takes only its own margins with it. */
function drawAlone(column: Column): void {
  for (const [el, there] of column.moving) {
    const own = ownOf(column, el);
    hold(column, el, { marginTop: own.top * there(), marginBottom: own.bottom * there() });
  }
}

function release(root: Element, column: Column): void {
  cancelAnimationFrame(column.frame);
  for (const held of column.holds.values()) held.cancel();
  columns.delete(root);
}

function draw(root: Element, column: Column): void {
  for (const el of column.moving.keys()) if (el.parentElement !== root) column.moving.delete(el);
  if (column.moving.size === 0) {
    release(root, column);
    return;
  }
  const all = [...root.children].filter(inColumn);
  const parts = all.map((el) => column.moving.get(el)?.() ?? 1);
  const { display, flexDirection, flexWrap, gridTemplateColumns, gridTemplateRows } = getComputedStyle(root);
  if (display.endsWith("grid")) {
    const plain =
      !gridTemplateColumns.trim().includes(" ") && gridTemplateRows.trim().split(/\s+/).length === all.length;
    if (plain) drawGrid(column, root, all, parts);
    else drawAlone(column);
  } else if (display.endsWith("flex")) {
    if (flexDirection === "column-reverse") {
      all.reverse();
      parts.reverse();
    }
    if (flexDirection.startsWith("column") && flexWrap === "nowrap") drawFlex(column, all, parts);
    else drawAlone(column);
  } else drawFlow(column, all, parts);
  cancelAnimationFrame(column.frame);
  column.frame = requestAnimationFrame(() => draw(root, column));
}

/** Before the next picture, once for all that start or stop together. */
function ask(root: Element, column: Column): void {
  if (column.asked) return;
  column.asked = true;
  queueMicrotask(() => {
    column.asked = false;
    if (columns.get(root) === column) draw(root, column);
  });
}

/** `there` says how much of it is there, from 0 to 1, for as long as it moves. */
export function joinColumn(el: Element, there: () => number): void {
  const root = el.parentElement;
  // Not in a part of the page that isn't shown: nothing there has a size.
  if (!root || root.getClientRects().length === 0) return;
  let column = columns.get(root);
  if (!column) {
    column = {
      moving: new Map(),
      own: new Map(),
      gap: parseFloat(getComputedStyle(root).rowGap) || 0,
      holds: new Map(),
      frame: 0,
      asked: false,
    };
    columns.set(root, column);
  }
  column.moving.set(el, there);
  ask(root, column);
}

/** It's open, or hidden, and the page's own margins are right again. */
export function leaveColumn(el: Element): void {
  for (const [root, column] of columns) if (column.moving.delete(el)) ask(root, column);
}
