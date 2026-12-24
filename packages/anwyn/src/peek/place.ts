// Where the picture goes so that all of it is in the window. Pure: no DOM.

export interface Point {
  x: number;
  y: number;
}
export interface Size {
  width: number;
  height: number;
}

/** The most it leans, in degrees. */
export const LEAN = 5;

const clampTo = (value: number, low: number, high: number): number => Math.max(low, Math.min(value, high));

/** What to keep clear of the window's edges: a little, and the corners that stick out when it leans. */
export const marginFor = (size: Size): number =>
  8 + (Math.sin((LEAN * Math.PI) / 180) * Math.max(size.width, size.height)) / 2;

/** Moves a top left corner the least that shows the whole box. A box too big for the window starts at its edge. */
export function keepInside(at: Point, size: Size, view: Size): Point {
  const margin = marginFor(size);
  return {
    x: clampTo(at.x, margin, view.width - size.width - margin),
    y: clampTo(at.y, margin, view.height - size.height - margin),
  };
}

/** Beside the pointer, on the side the words run towards, or the other when there's no room. */
export function besidePointer(pointer: Point, size: Size, view: Size, gap: number, rtl: boolean): Point {
  const margin = marginFor(size);
  const right = pointer.x + gap;
  const left = pointer.x - gap - size.width;
  const fits = rtl ? left >= margin : right + size.width <= view.width - margin;
  const x = fits === rtl ? left : right;
  return keepInside({ x, y: pointer.y - size.height / 2 }, size, view);
}

/** Over the end of a row, for when there's no mouse to go by. */
export function atRowEnd(
  row: { left: number; right: number; top: number; height: number },
  size: Size,
  view: Size,
  rtl: boolean,
): Point {
  const x = rtl ? row.left : row.right - size.width;
  return keepInside({ x, y: row.top + row.height / 2 - size.height / 2 }, size, view);
}
