// Where the names go: beside their places, on the world's near side, never on each other. No React, no DOM.

/** Which side of its place a name is on, or -1 for no room. */
export type Side = 0 | 1 | 2 | 3 | -1;

export interface Tag {
  /** Its place, in px from the top left of the picture. */
  x: number;
  y: number;
  /** Towards you, 0 at the edge of the world to 1 in the middle, below 0 behind it. */
  z: number;
  width: number;
  height: number;
  chosen: boolean;
  /** The side it had, kept for as long as it fits: names don't hop about. */
  side: Side;
}
export interface Spot {
  side: Side;
  left: number;
  top: number;
}
interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const GAP = 11;
/** Below this a place is so near the edge of the world that its name would hang in the air. */
export const EDGE = 0.16;

function box({ x, y, width: w, height: h }: Tag, side: number): Box {
  const left = side === 0 ? x + GAP : side === 1 ? x - GAP - w : x - w / 2;
  const top = side === 2 ? y - GAP - h : side === 3 ? y + GAP : y - h / 2;
  return { left, top, right: left + w, bottom: top + h };
}
const meets = (a: Box, b: Box, room: number): boolean =>
  a.left < b.right + room && b.left < a.right + room && a.top < b.bottom + room && b.top < a.bottom + room;

/** Gives each name a spot. The chosen one always has one while it's on the near side; the rest go by nearness. */
export function layOut(tags: readonly Tag[], width: number, height: number): Spot[] {
  const taken: Box[] = [];
  const spots: Spot[] = tags.map(({ x, y }) => ({ side: -1, left: x, top: y }));
  const order = tags.map((_, i) => i).filter((i) => tags[i].z > (tags[i].chosen ? 0 : EDGE));
  // Those already shown go before those that aren't, so that a world that turns doesn't make them flicker.
  const rank = (i: number): number => (tags[i].chosen ? 9 : 0) + (tags[i].side >= 0 ? 0.5 : 0) + tags[i].z;
  order.sort((a, b) => rank(b) - rank(a));
  const pins = order.map((i) => {
    const { x, y } = tags[i];
    return { i, left: x - 4, top: y - 4, right: x + 4, bottom: y + 4 };
  });
  for (const i of order) {
    const tag = tags[i];
    const outward = tag.x < width / 2 ? [1, 0] : [0, 1];
    const sides = tag.chosen ? [2, 3, 0, 1] : [...outward, 2, 3];
    const tries = tag.side >= 0 ? [tag.side, ...sides.filter((side) => side !== tag.side)] : sides;
    for (const side of tries) {
      const at = box(tag, side);
      const inside = at.left >= 0 && at.top >= 0 && at.right <= width && at.bottom <= height;
      const free = !taken.some((other) => meets(at, other, 4)) && !pins.some((pin) => pin.i !== i && meets(at, pin, 1));
      if (!inside || !free) continue;
      taken.push(at);
      spots[i] = { side: side as Side, left: at.left, top: at.top };
      break;
    }
    if (tag.chosen && spots[i].side < 0) {
      // No side has room: above or below it, pushed in from the edges.
      const side: Side = tag.y > height / 2 ? 2 : 3;
      const at = box(tag, side);
      const left = Math.max(0, Math.min(width - tag.width, at.left));
      const top = Math.max(0, Math.min(height - tag.height, at.top));
      taken.push({ left, top, right: left + tag.width, bottom: top + tag.height });
      spots[i] = { side, left, top };
    }
  }
  return spots;
}
