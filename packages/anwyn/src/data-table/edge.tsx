// A column's edge, to drag or to move with the arrow keys.
import { useState, type KeyboardEvent, type PointerEvent, type ReactElement } from "react";
import { useLatest } from "../internal/ref";
import { useFollow } from "../internal/use-follow";

const STEP = 16;
const NARROWEST = 72;

interface EdgeProps {
  label: string;
  width: number;
  /** Says how wide the column is as drawn, and keeps all the others at the width they have. */
  onStart: () => number;
  onWidth: (width: number) => void;
}

export function Edge({ label, width, onStart, onWidth }: EdgeProps): ReactElement {
  const follow = useFollow();
  // A drag outlives the render it began in.
  const latest = useLatest(onWidth);
  const [seen, setSeen] = useState(width);
  const wayOf = (el: Element): number => (getComputedStyle(el).direction === "rtl" ? -1 : 1);
  const set = (next: number): void => {
    const to = Math.max(NARROWEST, Math.round(next));
    setSeen(to);
    latest.current(to);
  };
  const down = (event: PointerEvent<HTMLSpanElement>): void => {
    if (event.button !== 0) return;
    event.preventDefault();
    const [x, from, way] = [event.clientX, onStart(), wayOf(event.currentTarget)];
    follow(
      event.pointerId,
      (move) => set(from + (move.clientX - x) * way),
      () => undefined,
    );
  };
  const key = (event: KeyboardEvent<HTMLSpanElement>): void => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    set(onStart() + (event.key === "ArrowRight" ? STEP : -STEP) * wayOf(event.currentTarget));
  };
  return (
    <span
      className="anwyn-data-table-edge"
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={seen}
      aria-valuemin={NARROWEST}
      aria-valuemax={Math.max(1200, seen)}
      tabIndex={0}
      onFocus={(event) => setSeen(Math.round(event.currentTarget.parentElement?.offsetWidth ?? width))}
      onPointerDown={down}
      onKeyDown={key}
    />
  );
}
