import { useState, type KeyboardEvent, type ReactElement } from "react";
import { useIsoLayoutEffect } from "../internal/ref";
import { nearest } from "./time";

interface ListProps {
  label: string;
  times: readonly number[];
  write: (minutes: number) => string;
  /** The time chosen, or null. */
  chosen: number | null;
  /** Where to open: the chosen time, or now. */
  start: number;
  onPick: (minutes: number) => void;
}

/** Every time offered, one below the other. One of them is in the tab order. */
export function List({ label, times, write, chosen, start, onPick }: ListProps): ReactElement {
  const [at, setAt] = useState(() => nearest(times, start));
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const active = Math.min(at, times.length - 1);

  useIsoLayoutEffect(() => {
    const option = box?.children[active] as HTMLElement | undefined;
    if (!box || !option) return;
    // The list alone scrolls, never the page.
    if ("scrollTo" in box) box.scrollTo({ top: option.offsetTop - (box.clientHeight - option.offsetHeight) / 2 });
    option.focus({ preventScroll: true });
  }, [box]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const moves: Record<string, number> = {
      ArrowDown: active + 1,
      ArrowUp: active - 1,
      PageDown: active + 6,
      PageUp: active - 6,
      Home: 0,
      End: times.length - 1,
    };
    if (!(event.key in moves)) return;
    event.preventDefault();
    const to = Math.max(0, Math.min(times.length - 1, moves[event.key]));
    setAt(to);
    (event.currentTarget.children[to] as HTMLElement).focus();
  };

  return (
    <div ref={setBox} role="listbox" aria-label={label} className="anwyn-time-list" onKeyDown={onKeyDown}>
      {times.map((minutes, i) => (
        <button
          key={minutes}
          type="button"
          role="option"
          aria-selected={minutes === chosen}
          tabIndex={i === active ? 0 : -1}
          data-anwyn-roving={i === active ? "" : undefined}
          onFocus={() => setAt(i)}
          onClick={() => onPick(minutes)}
        >
          {write(minutes)}
        </button>
      ))}
    </div>
  );
}
