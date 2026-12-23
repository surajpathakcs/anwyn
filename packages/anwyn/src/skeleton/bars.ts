// Turns the places of words and pictures into bars. Pure.

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Radii in the order CSS has them: top left, top right, bottom right, bottom left. */
export type Corners = readonly [number, number, number, number];

export interface Bar extends Box {
  corners: Corners;
}

/** One run of words on one line. */
export interface Words extends Box {
  /** Font size in pixels. */
  size: number;
  /** Which block of text it belongs to. Lines never join across blocks. */
  block: number;
}

const HEIGHT = 0.62;
// The middle of the small letters lies a little under the middle of the line's box.
const DROP = 0.08;

/** The part of `box` inside `frame`, or null if none is. */
export function intersect(box: Box, frame: Box): Box | null {
  const x = Math.max(box.x, frame.x);
  const y = Math.max(box.y, frame.y);
  const w = Math.min(box.x + box.w, frame.x + frame.w) - x;
  const h = Math.min(box.y + box.h, frame.y + frame.h) - y;
  return w > 0 && h > 0 ? { x, y, w, h } : null;
}

/** `bar` as seen through a frame that clips it. A corner it shares with the frame takes the frame's rounding. */
export function clipBar(bar: Bar, frame: Bar): Bar | null {
  const seen = intersect(bar, frame);
  if (!seen) return null;
  const near = (a: number, b: number): boolean => Math.abs(a - b) < 1;
  const left = near(seen.x, frame.x);
  const top = near(seen.y, frame.y);
  const right = near(seen.x + seen.w, frame.x + frame.w);
  const bottom = near(seen.y + seen.h, frame.y + frame.h);
  const [a, b, c, d] = bar.corners;
  const [fa, fb, fc, fd] = frame.corners;
  return {
    ...seen,
    corners: [
      top && left ? Math.max(a, fa) : a,
      top && right ? Math.max(b, fb) : b,
      bottom && right ? Math.max(c, fc) : c,
      bottom && left ? Math.max(d, fd) : d,
    ],
  };
}

function sameLine(a: Words, b: Words): boolean {
  const apart = Math.abs(a.y + a.h / 2 - (b.y + b.h / 2));
  const gap = Math.max(a.x, b.x) - Math.min(a.x + a.w, b.x + b.w);
  return a.block === b.block && apart < Math.min(a.h, b.h) / 2 && gap <= Math.max(a.size, b.size);
}

function join(a: Words, b: Words): Words {
  const x = Math.min(a.x, b.x);
  const { y, h, size, block } = a.size >= b.size ? a : b;
  return { x, w: Math.max(a.x + a.w, b.x + b.w) - x, y, h, size, block };
}

/** One round bar for each line of text. */
export function textBars(words: readonly Words[]): Bar[] {
  const lines: Words[] = [];
  for (const run of words) {
    const at = lines.findLastIndex((line) => sameLine(line, run));
    if (at < 0) lines.push(run);
    else lines[at] = join(lines[at], run);
  }
  return lines.map(({ x, y, w, h, size }) => {
    const tall = size * HEIGHT;
    const r = Math.min(tall, w) / 2;
    return { x, y: y + h / 2 + size * DROP - tall / 2, w, h: tall, corners: [r, r, r, r] };
  });
}

const px = (n: number): number => Math.round(n * 100) / 100;

/** Every bar as one SVG path. */
export function outline(bars: readonly Bar[]): string {
  return bars
    .map(({ x, y, w, h, corners }) => {
      const [a, b, c, d] = corners.map(px);
      return (
        `M${px(x + a)} ${px(y)}H${px(x + w - b)}a${b} ${b} 0 0 1 ${b} ${b}` +
        `V${px(y + h - c)}a${c} ${c} 0 0 1 ${-c} ${c}` +
        `H${px(x + d)}a${d} ${d} 0 0 1 ${-d} ${-d}` +
        `V${px(y + a)}a${a} ${a} 0 0 1 ${a} ${-a}Z`
      );
    })
    .join("");
}
