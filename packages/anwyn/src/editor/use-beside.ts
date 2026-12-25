// Keeps a small panel of ours beside a place in the text, in the top layer.
import type { RefObject } from "react";
import { followAnchor } from "../internal/follow-anchor";
import { place, type Box, type Side } from "../internal/place";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";

interface Beside {
  panel: RefObject<HTMLElement | null>;
  text: RefObject<HTMLElement | null>;
  isOpen: boolean;
  side: Side;
  /** The place it belongs to, which may move with every letter. */
  boxOf: () => Box | null;
  onAway: () => void;
}

export function useBeside({ panel, text, isOpen, side, boxOf, onAway }: Beside): void {
  const now = useLatest({ boxOf, onAway });
  const lay = useLatest(() => {
    const [el, page] = [panel.current, document.documentElement];
    const anchor = boxOf();
    if (!el || !anchor) return;
    const view = window.visualViewport;
    const { left, top } = place({
      anchor,
      size: { width: el.offsetWidth, height: el.offsetHeight },
      // Without what a phone's keyboard covers.
      view: { width: page.clientWidth, height: view ? view.offsetTop + view.height : window.innerHeight },
      side,
      align: side === "top" ? "center" : "start",
      gap: 8,
      least: 0,
      rtl: getComputedStyle(el).direction === "rtl",
    });
    el.style.translate = `${Math.round(left)}px ${Math.round(top)}px`;
  });
  useIsoLayoutEffect(() => {
    const [el, anchor] = [panel.current, text.current];
    if (!isOpen || !el || !anchor) return;
    el.showPopover();
    const view = window.visualViewport;
    const again = (): void => lay.current();
    view?.addEventListener("resize", again);
    const stop = followAnchor({ anchor, panel: el, lay: again, onAway: () => now.current.onAway() });
    return () => {
      stop();
      view?.removeEventListener("resize", again);
      if (el.matches(":popover-open")) el.hidePopover();
    };
  }, [isOpen, panel, text, lay, now]);
  useIsoLayoutEffect(() => {
    if (isOpen) lay.current();
  });
}
