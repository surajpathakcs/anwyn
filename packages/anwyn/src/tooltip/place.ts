// Where a tooltip or card goes beside its element, and where its arrow points. Pure.
import { clamp } from "../internal/math";
import type { TooltipSide } from "./types";

/** The least room to the edge of the window, in CSS pixels. */
const SPARE = 8;
/** How near a corner the arrow may come. */
const CORNER = 12;

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface Place {
  left: number;
  top: number;
  side: TooltipSide;
  /** How far along the edge facing the element the arrow is. */
  arrow: number;
}

interface Measures {
  anchor: Box;
  size: { width: number; height: number };
  view: { width: number; height: number };
  side: TooltipSide;
  /** Between the element and the tooltip. */
  gap: number;
}

const OPPOSITE = { top: "bottom", bottom: "top", left: "right", right: "left" } as const;

export function place({ anchor, size, view, side, gap }: Measures): Place {
  const spare = (of: TooltipSide): number => {
    const room = {
      top: anchor.top - size.height,
      bottom: view.height - anchor.top - anchor.height - size.height,
      left: anchor.left - size.width,
      right: view.width - anchor.left - anchor.width - size.width,
    };
    return room[of] - gap - SPARE;
  };
  // The other side only when this one is too tight and that one is better.
  const to = spare(side) < 0 && spare(OPPOSITE[side]) > spare(side) ? OPPOSITE[side] : side;
  const upright = to === "top" || to === "bottom";
  const within = (at: number, length: number, limit: number): number =>
    clamp(at, SPARE, Math.max(SPARE, limit - SPARE - length));
  const centre = upright ? anchor.left + anchor.width / 2 : anchor.top + anchor.height / 2;
  const length = upright ? size.width : size.height;
  const along = within(centre - length / 2, length, upright ? view.width : view.height);
  const away = {
    top: anchor.top - gap - size.height,
    bottom: anchor.top + anchor.height + gap,
    left: anchor.left - gap - size.width,
    right: anchor.left + anchor.width + gap,
  }[to];
  return {
    left: upright ? along : away,
    top: upright ? away : along,
    side: to,
    arrow: clamp(centre - along, Math.min(CORNER, length / 2), Math.max(length - CORNER, length / 2)),
  };
}
