// Finished strokes, and the SVG they or a typed name make. Pure.

import { outline, thin, type Nib } from "./ink";

export interface Stroke {
  /** The outline of the ink. */
  d: string;
  /** The way the pen went, and its mean width: what is drawn back out on clearing. */
  line: string;
  width: number;
  /** left, top, right, bottom */
  box: readonly [number, number, number, number];
}

export interface Drawing {
  svg: string;
  width: number;
  height: number;
}

/** Room left around the ink, in pad units. */
const ROOM = 8;
/** How far a simplified line may stray from the drawn one, in pad units. */
const SLACK = 0.35;
/** A typed name: its size, the height of its picture and the room at both ends together. */
export const TYPE_SIZE = 48;
const TYPE_HEIGHT = 76;
const TYPE_ROOM = 32;

const short = (n: number): number => Math.round(n * 10) / 10;

export function strokeOf(all: readonly Nib[]): Stroke {
  const nibs = thin(all, SLACK);
  const box: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
  let width = 0;
  for (const { x, y, r } of nibs) {
    box[0] = Math.min(box[0], x - r);
    box[1] = Math.min(box[1], y - r);
    box[2] = Math.max(box[2], x + r);
    box[3] = Math.max(box[3], y + r);
    width += (2 * r) / nibs.length;
  }
  const points = nibs.map(({ x, y }) => `${short(x)} ${short(y)}`);
  const line = points.length === 1 ? `M${points[0]}h.1` : `M${points.join("L")}`;
  return { d: outline(nibs), line, width: short(width), box };
}

/** Makes any text safe inside SVG: characters XML can't hold are dropped, the rest escaped. */
export const escapeXml = (text: string): string =>
  text
    .replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "")
    .replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const svgOf = (x: number, y: number, width: number, height: number, inside: string): Drawing => ({
  svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${width} ${height}" fill="currentColor">${inside}</svg>`,
  width,
  height,
});

/** The strokes, cropped to the ink. Null when there are none. */
export function inkDrawing(strokes: readonly Stroke[]): Drawing | null {
  if (strokes.length === 0) return null;
  const x = Math.floor(Math.min(...strokes.map((s) => s.box[0])) - ROOM);
  const y = Math.floor(Math.min(...strokes.map((s) => s.box[1])) - ROOM);
  const right = Math.ceil(Math.max(...strokes.map((s) => s.box[2])) + ROOM);
  const bottom = Math.ceil(Math.max(...strokes.map((s) => s.box[3])) + ROOM);
  return svgOf(x, y, right - x, bottom - y, strokes.map((s) => `<path d="${s.d}"/>`).join(""));
}

/** A typed name as SVG text. `textWidth` is how wide it measured at TYPE_SIZE. Null for a blank name. */
export function typedDrawing(name: string, font: string, textWidth: number): Drawing | null {
  const said = name.trim();
  if (!said) return null;
  const width = Math.ceil(textWidth) + TYPE_ROOM;
  const text = `<text x="${width / 2}" y="${TYPE_SIZE + 4}" text-anchor="middle" font-size="${TYPE_SIZE}" font-family="${escapeXml(font)}">${escapeXml(said)}</text>`;
  return svgOf(0, 0, width, TYPE_HEIGHT, text);
}
