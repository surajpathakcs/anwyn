// Following a pointer from cell to cell.
import { useEffect, useRef, type PointerEvent } from "react";
import { createNudge } from "../internal/edge-scroll";
import { createLoop, type Loop } from "../internal/loop";
import { clamp } from "../internal/math";
import { useFollow } from "../internal/use-follow";
import type { Grid } from "./use-grid";
import type { View } from "./use-view";

/** Past an edge it scrolls, faster the further out (px/s). A finger can't go past the edge of a phone, so it starts inside. */
const SPEED = 1400;
const INSIDE = { mouse: 4, touch: 44 };

const speedAt = (at: number, start: number, end: number, zone: number): number =>
  (clamp((at - (end - zone)) / 90) - clamp((start + zone - at) / 90)) * SPEED;

export type Drag = (
  event: PointerEvent,
  over: (row: number, col: number) => void,
  end?: (kept: boolean) => void,
) => void;

export function useDrag<Row>({ now, scroller }: Grid<Row>, view: View): Drag {
  const follow = useFollow();
  const loop = useRef<Loop | null>(null);
  useEffect(() => () => loop.current?.dispose(), []);

  /** The cell at a point, or the nearest that's in view. */
  const spotAt = (x: number, y: number): { row: number; col: number } => {
    const el = scroller.current;
    const body = el?.querySelector("[data-body]")?.getBoundingClientRect();
    if (!el || !body) return { row: 0, col: 0 };
    const frame = el.getBoundingClientRect();
    const head = el.querySelector("[data-head]")?.getBoundingClientRect().bottom ?? frame.top;
    const within = clamp(y, head + 1, frame.top + el.clientHeight - 1);
    const row = clamp(Math.floor((within - body.top) / view.rowHeight()), 0, now.current.rows.length - 1);
    let [col, least] = [0, Infinity];
    el.querySelectorAll("[data-head]").forEach((cell, i) => {
      const { left, right } = cell.getBoundingClientRect();
      const away = Math.max(left - x, x - right, 0);
      // The pinned ones lie over the others, and come first.
      if (away < least) [col, least] = [i, away];
    });
    return { row, col };
  };

  /** Follows the pointer from cell to cell, scrolling past the edges. */
  return (event, over, end) => {
    const el = scroller.current;
    if (!el) return;
    const zone = event.pointerType === "mouse" ? INSIDE.mouse : INSIDE.touch;
    const nudge = createNudge();
    let [x, y] = [event.clientX, event.clientY];
    const act = (): void => {
      const { row, col } = spotAt(x, y);
      over(row, col);
    };
    const scroll = (dt: number): boolean => {
      const frame = el.getBoundingClientRect();
      const [across, down] = [speedAt(x, frame.left, frame.right, zone), speedAt(y, frame.top, frame.bottom, zone)];
      const moved = nudge(el, "x", across * dt);
      const went = nudge(el, "y", down * dt) || moved;
      if (went) act();
      return went;
    };
    loop.current?.dispose();
    const own = createLoop({ target: el, step: scroll });
    loop.current = own;
    follow(
      event.pointerId,
      (next) => {
        [x, y] = [next.clientX, next.clientY];
        act();
        own.wake();
      },
      (_, cancelled) => {
        own.dispose();
        end?.(!cancelled);
      },
    );
  };
}
