// Keeps the mark on the chosen option: how far each of its sides is from the track's, as two CSS lengths that move at
// their own pace.
import { useRef, type RefObject } from "react";
import { prefersReducedMotion } from "../internal/media";
import { useIsoLayoutEffect } from "../internal/ref";

/** Puts the mark on `cell`. Returns which way it had to go. */
function place(track: HTMLElement, cell: HTMLElement): number {
  const left = cell.offsetLeft;
  const right = track.offsetWidth - left - cell.offsetWidth;
  const was = parseFloat(track.style.getPropertyValue("--anwyn-toggle-left"));
  track.style.setProperty("--anwyn-toggle-left", `${left}px`);
  track.style.setProperty("--anwyn-toggle-right", `${right}px`);
  return left - was;
}

/** Brings an option to the middle of a list too narrow for all of them. */
function reveal(list: HTMLElement, cell: HTMLElement, behavior: ScrollBehavior): void {
  if (list.scrollWidth <= list.clientWidth) return;
  const a = list.getBoundingClientRect();
  const b = cell.getBoundingClientRect();
  list.scrollBy({ left: b.left + b.width / 2 - (a.left + a.width / 2), behavior });
}

export function useMark(ref: RefObject<HTMLElement | null>, shown: number, chosen: number, count: number): void {
  const wide = useRef("");

  useIsoLayoutEffect(() => {
    const track = ref.current;
    const cell = shown < 0 ? undefined : track?.querySelectorAll<HTMLElement>(":scope > label")[shown];
    if (!track || !cell) {
      track?.removeAttribute("data-anwyn-placed");
      return;
    }
    // Appearing isn't a journey: it shows up where it belongs.
    const isNew = !track.hasAttribute("data-anwyn-placed");
    const way = place(track, cell);
    // The side that leads is quicker than the one that follows, so the mark stretches on its way.
    if (isNew) track.removeAttribute("data-anwyn-going");
    else if (way) track.setAttribute("data-anwyn-going", way > 0 ? "right" : "left");
    track.setAttribute("data-anwyn-placed", "");

    const watch = new ResizeObserver(() => {
      // A new size isn't a journey either.
      if (place(track, cell)) track.removeAttribute("data-anwyn-going");
    });
    watch.observe(track);
    watch.observe(cell);
    return () => watch.disconnect();
  }, [ref, shown, count]);

  useIsoLayoutEffect(() => {
    const track = ref.current;
    const list = track?.parentElement;
    const cell = chosen < 0 ? undefined : track?.querySelectorAll<HTMLElement>(":scope > label")[chosen];
    if (!list || !cell) return;
    const widths = (): string => `${list.clientWidth} ${list.scrollWidth}`;
    const smooth = wide.current !== "" && !prefersReducedMotion();
    reveal(list, cell, smooth ? "smooth" : "instant");
    wide.current = widths();
    // With less room, or larger words, it may have ended up out of sight.
    const watch = new ResizeObserver(() => {
      if (widths() === wide.current) return;
      wide.current = widths();
      reveal(list, cell, "instant");
    });
    watch.observe(list);
    watch.observe(track);
    return () => watch.disconnect();
  }, [ref, chosen, count]);
}
