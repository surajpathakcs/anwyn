// Keeps a note or a list beside the cell it belongs to, above everything else on the page.
import { useRef, type RefObject } from "react";
import { followAnchor, viewSize } from "../internal/follow-anchor";
import { place } from "../internal/place";
import { useIsoLayoutEffect } from "../internal/ref";

/** `cell` is where it stands: another one, and it's put in place anew. */
export function useBeside(scroller: RefObject<HTMLDivElement | null>, cell: string): RefObject<HTMLDivElement | null> {
  const panel = useRef<HTMLDivElement>(null);
  useIsoLayoutEffect(() => {
    const el = panel.current;
    const frame = scroller.current;
    const anchor = frame?.querySelector<HTMLElement>("[data-at]");
    if (!el || !frame || !anchor) return;
    if ("showPopover" in el) el.showPopover();
    const lay = (): void => {
      const [spot, whole] = [anchor.getBoundingClientRect(), frame.getBoundingClientRect()];
      // Scrolled out of the grid, it would point at something else.
      const away =
        spot.bottom < whole.top || spot.top > whole.bottom || spot.right < whole.left || spot.left > whole.right;
      el.style.visibility = away ? "hidden" : "";
      const { left, top } = place({
        anchor: spot,
        size: { width: el.offsetWidth, height: el.offsetHeight },
        view: viewSize(),
        ...{ side: "bottom", align: "start", gap: 6, least: 0 },
        rtl: getComputedStyle(frame).direction === "rtl",
      });
      el.style.left = `${left}px`;
      el.style.top = `${top}px`;
    };
    return followAnchor({ anchor, panel: el, lay, onAway: () => undefined });
  }, [scroller, cell]);
  return panel;
}
