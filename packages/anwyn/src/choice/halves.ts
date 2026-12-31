// The two halves of a card's border, both from the side where its neighbour is. Pure: no DOM.
import { clamp } from "../internal/math";

export type Card = Pick<DOMRect, "x" | "y" | "width" | "height">;
export type Side = "top" | "right" | "bottom" | "left";

/** How thick the line is. */
const LINE = 1.5;
const SIDES: readonly Side[] = ["top", "right", "bottom", "left"];
/** Clockwise along each of them. */
const AHEAD = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
] as const;
const n = (value: number): string => String(Math.round(value * 100) / 100);

/** The side of `card` that faces `other`: one beside it, or else above or below. */
export function facing(card: Card, other: Card): Side {
  if (other.x >= card.x + card.width - 1) return "right";
  if (other.x + other.width <= card.x + 1) return "left";
  return other.y > card.y ? "bottom" : "top";
}

/** From the middle of `side` to the middle of the one across from it: clockwise, and the other way round. */
export function halves({ x, y, width, height }: Card, radius: number, side: Side): [string, string] {
  const inset = LINE / 2;
  const [l, t, r, b] = [x + inset, y + inset, x + width - inset, y + height - inset];
  const curve = clamp(radius - inset, 0, Math.min(r - l, b - t) / 2);
  const middles = [
    [(l + r) / 2, t],
    [r, (t + b) / 2],
    [(l + r) / 2, b],
    [l, (t + b) / 2],
  ];
  /** At the end of each side, clockwise. */
  const corners = [
    [r, t],
    [r, b],
    [l, b],
    [l, t],
  ];
  const half = (way: 1 | -1): string => {
    let at = SIDES.indexOf(side);
    let path = `M${middles[at].map(n).join(" ")}`;
    for (let i = 0; i < 2; i++) {
      const next = (at + way + 4) % 4;
      const [cx, cy] = corners[way > 0 ? at : next];
      const [ax, ay] = AHEAD[at];
      const [bx, by] = AHEAD[next];
      path += `L${n(cx - ax * curve * way)} ${n(cy - ay * curve * way)}`;
      path += `A${n(curve)} ${n(curve)} 0 0 ${way > 0 ? 1 : 0} ${n(cx + bx * curve * way)} ${n(cy + by * curve * way)}`;
      at = next;
    }
    // A pixel past it, so there's no hairline where the two meet.
    const [mx, my] = middles[at];
    return `${path}L${n(mx + AHEAD[at][0] * way)} ${n(my + AHEAD[at][1] * way)}`;
  };
  return [half(1), half(-1)];
}
