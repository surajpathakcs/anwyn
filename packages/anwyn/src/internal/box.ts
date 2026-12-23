// A picture at rest in one place, made to look like it's in another. Pure: no DOM.

export interface Size {
  width: number;
  height: number;
}
export interface Box extends Size {
  left: number;
  top: number;
}

const px = (n: number): string => `${String(Math.round(n * 100) / 100)}px`;

/** The transform that puts a picture resting at `home` over `box`, keeping its own shape. */
export function onto(box: Box, home: Box): string {
  const x = box.left + box.width / 2 - home.left - home.width / 2;
  const y = box.top + box.height / 2 - home.top - home.height / 2;
  const scale = Math.max(box.width / home.width, box.height / home.height);
  return `translate(${px(x)}, ${px(y)}) scale(${String(Math.round(scale * 10000) / 10000)})`;
}

/** How a picture resting at `home` is cut to look like a thumbnail at `thumb` that covers its box. */
export function cut(thumb: Box, home: Box, radius: number): string {
  const scale = Math.max(thumb.width / home.width, thumb.height / home.height);
  const x = Math.max(0, (home.width - thumb.width / scale) / 2);
  const y = Math.max(0, (home.height - thumb.height / scale) / 2);
  return `inset(${px(y)} ${px(x)} round ${px(radius / scale)})`;
}
