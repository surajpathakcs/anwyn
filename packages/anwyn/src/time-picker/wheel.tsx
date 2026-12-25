import { useState, type KeyboardEvent, type ReactElement } from "react";
import { prefersReducedMotion } from "../internal/media";
import { useIsoLayoutEffect } from "../internal/ref";

interface WheelProps {
  id: string;
  label: string;
  items: readonly { key: number; text: string }[];
  /** Which one stands in the middle. */
  at: number;
  onAt: (at: number) => void;
  first?: boolean;
  /** It is turning, or has been asked to. */
  onStir: () => void;
  /** A number was tapped, which is a choice even if it stands there already. */
  onChoose: () => void;
}

/** A drum of numbers. The page's own scrolling turns it, so it has its weight and comes to rest on one. */
export function Wheel({ id, label, items, at, onAt, first = false, onStir, onChoose }: WheelProps): ReactElement {
  // Held as state, so it is placed once the sheet around it is shown.
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const rowOf = (el: HTMLElement): number => (el.firstElementChild as HTMLElement | null)?.offsetHeight ?? 0;

  // Only when it isn't there already: a finger on it is left alone.
  useIsoLayoutEffect(() => {
    const row = box ? rowOf(box) : 0;
    if (box && row && Math.round(box.scrollTop / row) !== at) box.scrollTo({ top: at * row, behavior: "instant" });
  }, [box, items]);

  const go = (to: number, smooth: boolean): void => {
    const next = Math.max(0, Math.min(items.length - 1, to));
    const glides = smooth && !prefersReducedMotion();
    onStir();
    if (box && "scrollTo" in box) box.scrollTo({ top: next * rowOf(box), behavior: glides ? "smooth" : "instant" });
    if (!glides) onAt(next); // otherwise the scroll says where it has got to
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    const moves: Record<string, number> = {
      ArrowDown: at + 1,
      ArrowUp: at - 1,
      PageDown: at + 3,
      PageUp: at - 3,
      Home: 0,
      End: items.length - 1,
    };
    if (!(event.key in moves)) return;
    event.preventDefault();
    go(moves[event.key], false);
  };

  return (
    <div
      ref={setBox}
      role="listbox"
      tabIndex={0}
      aria-label={label}
      aria-activedescendant={items[at] ? `${id}-${items[at].key}` : undefined}
      className="anwyn-time-wheel"
      data-anwyn-roving={first ? "" : undefined}
      onKeyDown={onKeyDown}
      onScroll={(event) => {
        onStir();
        const row = rowOf(event.currentTarget);
        if (!row) return;
        const found = Math.max(0, Math.min(items.length - 1, Math.round(event.currentTarget.scrollTop / row)));
        if (found !== at) onAt(found);
      }}
    >
      {items.map((item, i) => (
        <div
          key={item.key}
          id={`${id}-${item.key}`}
          role="option"
          aria-selected={i === at}
          onClick={() => {
            onChoose();
            go(i, true);
          }}
        >
          {item.text}
        </div>
      ))}
    </div>
  );
}
