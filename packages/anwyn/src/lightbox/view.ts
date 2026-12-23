// Where the opened photo sits: zoomed, panned, or still in the shape of its thumbnail. Pure: no DOM.

export const MAX_SCALE = 4;

export interface Point {
  x: number;
  y: number;
}
export interface Size {
  width: number;
  height: number;
}
export interface Box extends Size {
  left: number;
  top: number;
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

const px = (n: number): string => `${String(Math.round(n * 100) / 100)}px`;

/** The transform that puts a photo resting at `home` over `box`, keeping its own shape. */
export function onto(box: Box, home: Box): string {
  const x = box.left + box.width / 2 - home.left - home.width / 2;
  const y = box.top + box.height / 2 - home.top - home.height / 2;
  const scale = Math.max(box.width / home.width, box.height / home.height);
  return `translate(${px(x)}, ${px(y)}) scale(${String(Math.round(scale * 10000) / 10000)})`;
}

/** How a photo resting at `home` is cut to look like a thumbnail at `thumb` that covers its box. */
export function cut(thumb: Box, home: Box, radius: number): string {
  const scale = Math.max(thumb.width / home.width, thumb.height / home.height);
  const x = Math.max(0, (home.width - thumb.width / scale) / 2);
  const y = Math.max(0, (home.height - thumb.height / scale) / 2);
  return `inset(${px(y)} ${px(x)} round ${px(radius / scale)})`;
}
