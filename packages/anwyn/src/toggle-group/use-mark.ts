// Keeps the mark on the chosen option: how far each of its sides is from the track's, as two CSS lengths that move at
// their own pace.
import { useRef, type RefObject } from "react";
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

/** `key` says which options there are: others bring other elements, even where the same place is chosen. */
export function useMark(ref: RefObject<HTMLElement | null>, shown: number, key: string): void {
  const last = useRef("");

  useIsoLayoutEffect(() => {
    const track = ref.current;
    const cell = shown < 0 ? undefined : track?.querySelectorAll<HTMLElement>(":scope > label")[shown];
    if (!track || !cell) {
      track?.removeAttribute("data-anwyn-placed");
      return;
    }
    // Appearing isn't a journey, and nor is coming among other options: it shows up where it belongs.
    const isNew = !track.hasAttribute("data-anwyn-placed") || last.current !== key;
    last.current = key;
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
  }, [ref, shown, key]);
}
