// A list that opens beside what's being typed, in the top layer, while the focus stays in the text.
import { useEffect, useRef, useState, type RefObject } from "react";
import { followAnchor } from "./follow-anchor";
import { place, type Box } from "./place";
import { useIsoLayoutEffect, useLatest } from "./ref";
import { whenStill } from "./still";

const GAP = 6;
/** Room for three or four rows, in ems. */
const ENOUGH = 10;

interface SideList {
  isOpen: boolean;
  panel: RefObject<HTMLElement | null>;
  /** What is watched: when it leaves the window, so does the list. */
  field: RefObject<HTMLElement | null>;
  /** What the list stands beside, if that isn't the whole field. Null when it can't be seen. */
  spot?: () => Box | null;
  /** As wide as the field. Default false. */
  isWide?: boolean;
  /** It has nothing to stand beside any more. */
  onAway: () => void;
}

/** What can be seen of the page: less than the window while a phone's keyboard is up. */
function seen(): Box {
  const page = document.documentElement;
  const view = window.visualViewport;
  const width = page.clientWidth || window.innerWidth;
  const height = page.clientHeight || window.innerHeight;
  // Zoomed in by hand, the page is still laid out in the whole window.
  if (!view || view.scale > 1.01) return { left: 0, top: 0, width, height };
  return { left: 0, top: view.offsetTop, width, height: Math.min(height, view.height) };
}

/**
 * Opens the panel, keeps it in place and lets it leave. The panel is `popover="manual"`; it's told how much room it has
 * by `--anwyn-list-room`, and its side by `data-anwyn-side`. Render it unless what this returns is "closed".
 */
export function useSideList(options: SideList): "closed" | "open" | "leaving" {
  const { isOpen, panel, field } = options;
  const [isHere, setHere] = useState(false);
  if (isOpen && !isHere) setHere(true);
  const now = useLatest(options);
  const again = useRef<(() => void) | null>(null);

  useIsoLayoutEffect(() => {
    const el = panel.current;
    if (!isHere || !el) return;
    if ("showPopover" in el) el.showPopover();
    return () => {
      if ("hidePopover" in el && el.isConnected) el.hidePopover();
    };
  }, [isHere, panel]);

  useIsoLayoutEffect(() => {
    const [el, anchor] = [panel.current, field.current];
    if (!isOpen || !el || !anchor) return;
    /** It's placed as if it were as tall as it has been, or it would change sides while typing makes it shorter. */
    let tallest = 0;
    const lay = (): void => {
      const { spot, isWide, onAway } = now.current;
      const beside = spot ? spot() : anchor.getBoundingClientRect();
      if (!beside) {
        onAway();
        return;
      }
      const view = seen();
      if (isWide) el.style.width = `${Math.min(beside.width, view.width - 16)}px`;
      tallest = Math.max(tallest, el.offsetHeight);
      const { direction, fontSize } = getComputedStyle(el);
      // Above a line of text it would cover what's just been written, so there it makes do with a few rows below.
      const needed = spot ? Math.min(tallest, parseFloat(fontSize) * ENOUGH || tallest) : tallest;
      const to = place({
        anchor: { left: beside.left, top: beside.top - view.top, width: beside.width, height: beside.height },
        size: { width: el.offsetWidth, height: needed },
        view,
        side: "bottom",
        align: "start",
        gap: GAP,
        least: 0,
        rtl: direction === "rtl",
      });
      el.style.setProperty("--anwyn-list-room", `${to.room}px`);
      el.style.left = `${to.left}px`;
      // Held by the edge that touches the text, so it can grow and shrink away from it.
      const isAbove = to.side === "top";
      el.style.top = isAbove ? "auto" : `${beside.top + beside.height + GAP}px`;
      el.style.bottom = isAbove ? `${window.innerHeight - beside.top + GAP}px` : "auto";
      el.dataset.anwynSide = to.side;
    };
    const unfollow = followAnchor({ anchor, panel: el, lay, onAway: () => now.current.onAway() });
    const view = window.visualViewport;
    view?.addEventListener("resize", lay);
    view?.addEventListener("scroll", lay);
    again.current = lay;
    return () => {
      again.current = null;
      unfollow();
      view?.removeEventListener("resize", lay);
      view?.removeEventListener("scroll", lay);
    };
  }, [isOpen, panel, field, now]);

  // What it stands beside moves as you type, and nothing else tells of it.
  const { spot } = options;
  useIsoLayoutEffect(() => {
    if (spot) again.current?.();
  });

  useEffect(() => {
    const el = panel.current;
    if (isOpen || !isHere) return;
    let isCurrent = true;
    const gone = (): void => {
      if (isCurrent) setHere(false);
    };
    if (el && "getAnimations" in el) void whenStill(el).then(gone);
    else queueMicrotask(gone);
    return () => {
      isCurrent = false;
    };
  }, [isOpen, isHere, panel]);

  return isOpen ? "open" : isHere ? "leaving" : "closed";
}

/** The row an arrow or a page key goes to, or null if it's no such key. One step past the end comes round. */
export function rowAfter(key: string, at: number, count: number): number | null {
  const steps = { ArrowDown: 1, ArrowUp: -1, PageDown: 8, PageUp: -8 }[key];
  if (steps === undefined || count === 0) return null;
  if (at < 0) return steps > 0 ? 0 : count - 1;
  if (Math.abs(steps) === 1) return (at + steps + count) % count;
  return Math.min(count - 1, Math.max(0, at + steps));
}
