// Where the opened photo sits: zoomed, panned, or still in the shape of its thumbnail. Pure: no DOM.

import type { Size } from "../internal/box";

export const MAX_SCALE = 4;

export interface Point {
  x: number;
  y: number;
}
/** A zoom: the photo scaled about its middle, then moved. */
export interface View extends Point {
  scale: number;
}

export const REST: View = { scale: 1, x: 0, y: 0 };

const within = (x: number, limit: number): number => Math.min(limit, Math.max(-limit, x)) + 0; // never -0

/** How far it can be moved each way before an edge of the photo comes inside the window. */
export const reach = (picture: Size, stage: Size, scale: number): Point => ({
  x: Math.max(0, (picture.width * scale - stage.width) / 2),
  y: Math.max(0, (picture.height * scale - stage.height) / 2),
});

export function hold(view: View, picture: Size, stage: Size): View {
  const scale = Math.min(MAX_SCALE, Math.max(1, view.scale));
  const limit = reach(picture, stage, scale);
  return { scale, x: within(view.x, limit.x), y: within(view.y, limit.y) };
}

/** Zooms to `scale` keeping what is under `at` (from the photo's middle) where it is. */
export function zoomAt(view: View, at: Point, scale: number, picture: Size, stage: Size): View {
  const to = Math.min(MAX_SCALE, Math.max(1, scale));
  const by = to / view.scale;
  return hold({ scale: to, x: at.x - (at.x - view.x) * by, y: at.y - (at.y - view.y) * by }, picture, stage);
}

/** A move that goes past its limit follows at a third of the finger. */
export function resist(at: number, limit: number): number {
  const over = Math.abs(at) - limit;
  return over <= 0 ? at : Math.sign(at) * (limit + over / 3);
}
