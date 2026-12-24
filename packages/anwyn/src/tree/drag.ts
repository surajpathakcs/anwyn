// Carrying a row: where it would land, what lights up, and what scrolls. No React.
import { createLoop } from "../internal/loop";
import { press, type PressStart } from "../internal/press";
import { createEdgeScroll } from "./edge-scroll";
import type { Place, Zone } from "./move";

/** Resting this long on a closed folder opens it (ms). */
const REST = 600;

export interface DragHandlers {
  lift: () => void;
  /** Where letting go there would put it, or null. */
  place: (over: string, zone: Zone) => Place | null;
  /** Opens a closed folder that is being rested on. */
  rest: (over: string) => void;
  /** Null when it was called off or let go nowhere. */
  end: (place: Place | null) => void;
}

/** Follows one press on a row, in case it becomes a drag. Returns a way to call it off, leaving nothing behind. */
export function drag(root: HTMLElement, item: HTMLElement, start: PressStart, on: DragHandlers): () => void {
  const line = root.querySelector<HTMLElement>(".anwyn-tree-line");
  let pointer = { x: start.clientX, y: start.clientY };
  let scroll: ReturnType<typeof createEdgeScroll> | undefined;
  let resting = 0;
  let restingOn = "";
  let place: Place | null = null;
  let into: Element | null = null;

  const show = (row: HTMLElement | null, zone: Zone): void => {
    into?.removeAttribute("data-anwyn-into");
    into = null;
    line?.removeAttribute("data-anwyn-on");
    if (!row || !place) return;
    if (zone === "into") {
      into = row;
      row.setAttribute("data-anwyn-into", "");
    } else if (line) {
      const box = row.getBoundingClientRect();
      const frame = root.getBoundingClientRect();
      const y = (zone === "after" ? box.bottom : box.top) - frame.top + root.scrollTop;
      line.style.translate = `${box.left - frame.left}px ${y}px`;
      line.style.width = `${box.width}px`;
      line.setAttribute("data-anwyn-on", "");
    }
  };

  const over = (x: number, y: number): void => {
    const row = document.elementFromPoint(x, y)?.closest<HTMLElement>(".anwyn-tree-row") ?? null;
    const node = row && root.contains(row) ? row.parentElement : null;
    const id = node?.dataset.id;
    let zone: Zone = "before";
    place = null;
    if (row && id !== undefined && node) {
      const box = row.getBoundingClientRect();
      const at = box.height > 0 ? (y - box.top) / box.height : 0.5;
      const folder = node.hasAttribute("aria-expanded") && node.getAttribute("aria-disabled") !== "true";
      const edge = folder ? 0.25 : 0.5;
      zone = at < edge ? "before" : at > 1 - edge || !folder ? "after" : "into";
      place = item.contains(node) ? null : on.place(id, zone);
    }
    show(row, zone);

    const rests = place && zone === "into" && node?.getAttribute("aria-expanded") === "false" ? (id ?? "") : "";
    if (rests === restingOn) return;
    clearTimeout(resting);
    restingOn = rests;
    if (rests) resting = window.setTimeout(() => on.rest(rests), REST);
  };

  const loop = createLoop({
    step(dt) {
      const scrolled = scroll?.(pointer.y, dt) ?? false;
      // The rows went by under a pointer that didn't move.
      if (scrolled) over(pointer.x, pointer.y);
      return scrolled;
    },
  });
  const tidy = (): void => {
    loop.dispose();
    clearTimeout(resting);
    item.removeAttribute("data-anwyn-carried");
    root.removeAttribute("data-anwyn-carrying");
    show(null, "before");
  };

  const letGo = press(start, {
    lift() {
      scroll = createEdgeScroll(root);
      item.setAttribute("data-anwyn-carried", "");
      root.setAttribute("data-anwyn-carrying", "");
      on.lift();
    },
    move(x, y) {
      pointer = { x, y };
      over(x, y);
      loop.wake();
    },
    end(keep) {
      tidy();
      on.end(keep ? place : null);
    },
  });

  return () => {
    letGo();
    tidy();
  };
}
