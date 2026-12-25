// Reads the size, place and corners of the element, and gives the same to the two boxes that carry the light.
import { perimeterOf, type Corners, type Perimeter } from "./perimeter";

export interface Shape {
  edge: Perimeter;
  width: number;
  height: number;
}

function cornersOf(round: readonly string[], width: number, height: number): Corners {
  const [a, b, c, d] = round.map((value) => {
    const size = parseFloat(value) || 0;
    return value.endsWith("%") ? (size / 100) * Math.min(width, height) : size;
  });
  return [a, b, c, d];
}

export function shapeOf(root: HTMLElement): Shape | null {
  const el = root.firstElementChild;
  if (!(el instanceof HTMLElement) || !el.offsetWidth) return null;
  const { offsetWidth: width, offsetHeight: height } = el;
  const own = getComputedStyle(el);
  const round = [
    own.borderTopLeftRadius,
    own.borderTopRightRadius,
    own.borderBottomRightRadius,
    own.borderBottomLeftRadius,
  ].map((r) => r.split(" ")[0]);
  const place = { x: el.offsetLeft, y: el.offsetTop, w: width, h: height };
  for (const [name, px] of Object.entries(place)) root.style.setProperty(`--anwyn-edge-${name}`, `${String(px)}px`);
  root.style.setProperty("--anwyn-edge-round", round.join(" "));
  return { edge: perimeterOf(width, height, cornersOf(round, width, height)), width, height };
}
