// A column's edge, to drag or to move with the arrow keys.
import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactElement } from "react";

const STEP = 16;
export const NARROWEST = 64;

interface EdgeProps {
  label: string;
  width: number | undefined;
  /** The column's width as drawn now. */
  onStart: () => number;
  onWidth: (width: number) => void;
}

export function Edge({ label, width, onStart, onWidth }: EdgeProps): ReactElement {
  const from = useRef<{ x: number; width: number; way: number } | null>(null);
  const [seen, setSeen] = useState(NARROWEST);
  const wayOf = (el: Element): number => (getComputedStyle(el).direction === "rtl" ? -1 : 1);
  const set = (next: number): void => onWidth(Math.max(NARROWEST, Math.round(next)));

  const down = (event: PointerEvent<HTMLSpanElement>): void => {
    if (event.button !== 0) return;
    event.preventDefault();
    const el = event.currentTarget;
    if ("setPointerCapture" in el) el.setPointerCapture(event.pointerId);
    from.current = { x: event.clientX, width: onStart(), way: wayOf(el) };
  };
  const move = (event: PointerEvent<HTMLSpanElement>): void => {
    const start = from.current;
    if (start) set(start.width + (event.clientX - start.x) * start.way);
  };
  const end = (): void => {
    from.current = null;
  };
  const key = (event: KeyboardEvent<HTMLSpanElement>): void => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const by = (event.key === "ArrowRight" ? STEP : -STEP) * wayOf(event.currentTarget);
    set(onStart() + by);
  };

  return (
    <span
      className="anwyn-table-edge"
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={width ?? seen}
      aria-valuemin={NARROWEST}
      aria-valuemax={Math.max(1200, width ?? seen)}
      tabIndex={0}
      onFocus={(event) => setSeen(Math.round(event.currentTarget.parentElement?.offsetWidth ?? NARROWEST))}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onKeyDown={key}
    />
  );
}
