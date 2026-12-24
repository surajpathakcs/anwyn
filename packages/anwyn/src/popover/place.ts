// Where a panel goes beside its button, how tall it may be, and the point it grows from. Pure.
import { clamp } from "../internal/math";
import type { PopoverAlign, PopoverSide } from "./types";

/** The least room to the edge of the window, in CSS pixels. */
export const SPARE = 8;
/** With less room than this on either side, it lies over its button instead. */
const LEAST = 160;
/** How near a corner the arrow may come. */
const CORNER = 18;

export interface Size {
  width: number;
  height: number;
}
export interface Box extends Size {
  left: number;
  top: number;
}

interface Measures {
  anchor: Box;
  /** The panel, as tall as it would like to be. */
  size: Size;
  view: Size;
  side: PopoverSide;
  align: PopoverAlign;
  /** Between the button and the panel. */
  gap: number;
  rtl: boolean;
}

export interface Place {
  left: number;
  top: number;
  side: PopoverSide;
  /** The tallest it may be. Any more scrolls inside. */
  room: number;
  /** The middle of the button's edge, from the panel's own corner. */
  origin: { x: number; y: number };
  /** How far along the edge facing the button the arrow is. */
  arrow: number;
}

const OPPOSITE = { top: "bottom", bottom: "top", left: "right", right: "left" } as const;

function pick(side: PopoverSide, size: Size, room: Record<PopoverSide, number>): PopoverSide {
  const fits = (to: PopoverSide): boolean => room[to] >= (to === "top" || to === "bottom" ? size.height : size.width);
  const other = OPPOSITE[side];
  if (fits(side)) return side;
  if (side === "top" || side === "bottom") return room[other] > room[side] ? other : side;
  if (fits(other)) return other;
  // Beside it there is no room at all, as on a phone.
  return pick("bottom", size, room);
}

export function place({ anchor, size, view, side, align, gap, rtl }: Measures): Place {
  const right = anchor.left + anchor.width;
  const bottom = anchor.top + anchor.height;
  const rooms = {
    top: anchor.top - gap - SPARE,
    bottom: view.height - bottom - gap - SPARE,
    left: anchor.left - gap - SPARE,
    right: view.width - right - gap - SPARE,
  };
  const to = pick(side, size, rooms);
  const upright = to === "top" || to === "bottom";
  const whole = Math.max(0, view.height - 2 * SPARE);
  const room = Math.min(whole, upright ? Math.max(rooms[to], LEAST) : whole);
  const width = size.width;
  const height = Math.min(size.height, room);

  const within = (at: number, length: number, limit: number): number =>
    clamp(at, SPARE, Math.max(SPARE, limit - SPARE - length));
  const lined = (at: number, long: number, length: number): number => {
    if (align === "center") return at + (long - length) / 2;
    return (align === "start") !== (upright && rtl) ? at : at + long - length;
  };
  const left = within(
    upright ? lined(anchor.left, anchor.width, width) : to === "left" ? anchor.left - gap - width : right + gap,
    width,
    view.width,
  );
  const top = within(
    upright ? (to === "top" ? anchor.top - gap - height : bottom + gap) : lined(anchor.top, anchor.height, height),
    height,
    view.height,
  );
  const origin = {
    x: (upright ? anchor.left + anchor.width / 2 : to === "left" ? anchor.left : right) - left,
    y: (upright ? (to === "top" ? anchor.top : bottom) : anchor.top + anchor.height / 2) - top,
  };
  const length = upright ? width : height;
  const arrow = clamp(
    upright ? origin.x : origin.y,
    Math.min(CORNER, length / 2),
    Math.max(length - CORNER, length / 2),
  );
  return { left, top, side: to, room, origin, arrow };
}
