// The soft mark behind the pointed or focused entry. internal/highlight.ts only goes up and down.
import { useRef, type RefObject } from "react";
import { useIsoLayoutEffect } from "../internal/ref";

/** Puts the mark on `to`, or with null where it rests: on the open entry, else the current one. */
function place(list: HTMLElement, to: HTMLElement | null): void {
  const target =
    to ??
    list.querySelector<HTMLElement>('[aria-expanded="true"]') ??
    list.querySelector<HTMLElement>("[aria-current]");
  // Appearing isn't a journey: it shows up where it belongs.
  list.toggleAttribute("data-anwyn-jumps", !list.hasAttribute("data-anwyn-marked"));
  list.toggleAttribute("data-anwyn-marked", target !== null);
  list.setAttribute("data-anwyn-placed", "");
  if (!target) return;
  list.style.setProperty("--anwyn-navbar-mark-x", `${target.offsetLeft}px`);
  list.style.setProperty("--anwyn-navbar-mark-w", `${target.offsetWidth}px`);
}

/** Returns a function that puts the mark on an entry, or with null sends it back to where it rests. */
export function useMark(
  list: RefObject<HTMLElement | null>,
  open: string | null,
  items: number,
): (to: HTMLElement | null) => void {
  const on = useRef<HTMLElement | null>(null);

  useIsoLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    on.current = null;
    place(el, null);
    const watch = new ResizeObserver(() => {
      place(el, on.current);
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [list, open, items]);

  return (to: HTMLElement | null): void => {
    on.current = to;
    if (list.current) place(list.current, to);
  };
}
