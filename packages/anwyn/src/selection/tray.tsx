import { useRef, useState, type KeyboardEvent, type ReactElement, type ReactNode, type RefObject } from "react";
import { cx } from "../internal/cx";
import { Count } from "./count";
import { Pile } from "./pile";
import type { SelectionAction } from "./types";
import { useWidth } from "./use-width";

interface TrayProps {
  ref: RefObject<HTMLDivElement | null>;
  picked: readonly string[];
  actions: readonly SelectionAction[];
  countOf: (n: number) => string;
  /** The id of the text that names the toolbar. */
  labelledBy: string;
  clearLabel: string;
  onClear: () => void;
  thumbOf: (key: string) => ReactNode;
  grid: RefObject<HTMLElement | null>;
}

/** The toolbar: what is picked, how many, and what can be done to them. */
export function Tray(props: TrayProps): ReactElement {
  const { ref, picked, actions, countOf, labelledBy, clearLabel, onClear, thumbOf, grid } = props;
  const [at, setAt] = useState(0);
  // The count it goes down with is the last one, not nought.
  const [count, setCount] = useState({ n: picked.length, up: true });
  if (picked.length && picked.length !== count.n) setCount({ n: picked.length, up: picked.length > count.n });
  const text = countOf(count.n);
  const reach = Math.min(at, actions.length);
  const buttons = useRef<HTMLDivElement>(null);
  useWidth(ref, text + actions.map((action) => action.label).join());

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const step = getComputedStyle(event.currentTarget).direction === "rtl" ? -1 : 1;
    const size = actions.length + 1;
    const moves: Partial<Record<string, number>> = {
      ArrowRight: (reach + step + size) % size,
      ArrowLeft: (reach - step + size) % size,
      Home: 0,
      End: size - 1,
    };
    const to = moves[event.key];
    if (to === undefined) return;
    event.preventDefault();
    buttons.current?.querySelectorAll("button")[to].focus({ preventScroll: true });
  };

  return (
    <div className="anwyn-selection-dock">
      <div
        ref={ref}
        role="toolbar"
        aria-labelledby={labelledBy}
        className="anwyn-selection-tray"
        data-anwyn-up={picked.length ? "" : undefined}
        inert={!picked.length}
        onKeyDown={onKeyDown}
      >
        <span className="anwyn-selection-bed" data-side="both" />
        <Pile picked={picked} thumbOf={thumbOf} grid={grid} />
        <Count text={text} up={count.up} />
        <div ref={buttons} className="anwyn-selection-actions" data-side="end">
          {actions.map((action, i) => (
            <button
              key={action.id}
              type="button"
              className={cx("anwyn-selection-action", action.danger && "anwyn-selection-danger")}
              tabIndex={i === reach ? 0 : -1}
              onFocus={() => setAt(i)}
              onClick={() => action.onSelect([...picked])}
            >
              {action.icon ? <span aria-hidden="true">{action.icon}</span> : null}
              <span className={action.icon ? "anwyn-selection-word" : undefined}>{action.label}</span>
            </button>
          ))}
          <button
            type="button"
            className="anwyn-selection-clear"
            aria-label={clearLabel}
            tabIndex={reach === actions.length ? 0 : -1}
            onFocus={() => setAt(actions.length)}
            onClick={onClear}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
