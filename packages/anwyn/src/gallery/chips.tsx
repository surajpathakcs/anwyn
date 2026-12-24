// The kinds, as a radio group in the manner of Tabs: a mark that stretches from one to the next.
import { useRef, type KeyboardEvent, type ReactElement } from "react";
import { useIsoLayoutEffect } from "../internal/ref";
import { moveTo } from "../internal/tab-keys";
import { useEdges } from "../internal/use-edges";
import type { Kind } from "./use-gallery";

interface ChipsProps {
  kinds: readonly Kind[];
  total: number;
  chosen: string;
  all: string;
  name: string;
  choose: (tag: string) => void;
}

export function Chips({ kinds, total, chosen, all, name, choose }: ChipsProps): ReactElement {
  const list = useRef<HTMLDivElement>(null);
  const chips = [{ tag: "", label: all, count: total }, ...kinds.map((kind) => ({ ...kind, label: kind.tag }))];
  const at = chips.findIndex((chip) => chip.tag === chosen);
  const last = useRef(at);
  const words = chips.map((chip) => `${chip.label} ${String(chip.count)}`).join();
  useEdges(list, chips.length);

  useIsoLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    const chip = el.querySelectorAll<HTMLElement>('[role="radio"]').item(at) as HTMLElement | null;
    const place = (): void => {
      el.toggleAttribute("data-anwyn-placed", chip !== null);
      if (!chip) return;
      el.style.setProperty("--anwyn-gallery-left", `${String(chip.offsetLeft)}px`);
      el.style.setProperty("--anwyn-gallery-right", `${String(el.scrollWidth - chip.offsetLeft - chip.offsetWidth)}px`);
    };
    if (at !== last.current) {
      el.setAttribute("data-anwyn-going", at > last.current ? "right" : "left");
      if (chip && el.scrollWidth > el.clientWidth)
        el.scrollTo({ left: chip.offsetLeft - (el.clientWidth - chip.offsetWidth) / 2, behavior: "smooth" });
      last.current = at;
    }
    place();
    const watch = new ResizeObserver(() => {
      el.removeAttribute("data-anwyn-going");
      place();
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [at, words]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const key = event.key === "ArrowDown" ? "ArrowRight" : event.key === "ArrowUp" ? "ArrowLeft" : event.key;
    const flips = key === event.key && getComputedStyle(event.currentTarget).direction === "rtl";
    const to = moveTo(key, Math.max(0, at), chips.length, flips);
    if (to === null) return;
    event.preventDefault();
    choose(chips[to].tag);
    event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')[to].focus({ preventScroll: true });
  };

  const inside = (chip: (typeof chips)[number]): ReactElement => (
    <>
      {chip.label}
      <span className="anwyn-gallery-count">{chip.count}</span>
    </>
  );
  return (
    <div ref={list} role="radiogroup" aria-label={name} className="anwyn-gallery-chips" onKeyDown={onKeyDown}>
      {chips.map((chip, i) => (
        <button
          key={chip.tag}
          type="button"
          role="radio"
          aria-checked={i === at}
          tabIndex={i === Math.max(0, at) ? 0 : -1}
          onClick={() => choose(chip.tag)}
        >
          {inside(chip)}
        </button>
      ))}
      {/* The same words in the chosen ink, seen only through the mark. */}
      <div className="anwyn-gallery-mark" aria-hidden="true">
        {chips.map((chip) => (
          <span key={chip.tag}>{inside(chip)}</span>
        ))}
      </div>
    </div>
  );
}
