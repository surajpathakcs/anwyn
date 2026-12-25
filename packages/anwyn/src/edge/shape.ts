// Reads the size, place and corners of the element, and gives the same to the two boxes that carry the light.
import { perimeterOf, type Corners, type Perimeter } from "./perimeter";

/** How far the light falls beside the edge, in px. The same as in the stylesheet. */
export const OUT = 24;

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

/** How far the glow would go past the page, or past a part of it that scrolls, and make it scroll sideways. */
function beside(el: Element): { left: number; right: number } {
  const own = el.getBoundingClientRect();
  let from = 0;
  let to = document.documentElement.clientWidth;
  for (let at = el.parentElement; at && at !== document.body; at = at.parentElement) {
    if (getComputedStyle(at).overflowX === "visible") continue;
    const inside = at.getBoundingClientRect().left + at.clientLeft;
    from = Math.max(from, inside);
    to = Math.min(to, inside + at.clientWidth);
  }
  const past = (room: number): number => Math.min(OUT, Math.max(0, Math.ceil(OUT - room)));
  return { left: past(own.left - from), right: past(to - own.right) };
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
  const { left, right } = beside(el);
  root.style.setProperty("--anwyn-edge-left", `${String(left)}px`);
  root.style.setProperty("--anwyn-edge-right", `${String(right)}px`);
  return { edge: perimeterOf(width, height, cornersOf(round, width, height)), width, height };
}
