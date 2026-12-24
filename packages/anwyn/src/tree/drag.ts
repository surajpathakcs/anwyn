// One press on a row, to see whether it becomes a drag, and the drag itself. No React.
import type { Place, Zone } from "./move";

/** A mouse lifts after this far (px); a finger after holding this long (ms), if it stays this still (px). */
const SLOP = 5;
const HOLD = 220;
const STILL = 8;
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

interface Start {
  pointerId: number;
  pointerType: string;
  clientX: number;
  clientY: number;
}

/** Returns a way to call it off, leaving nothing behind. */
export function drag(root: HTMLElement, item: HTMLElement, start: Start, on: DragHandlers): () => void {
  const touch = start.pointerType === "touch";
  const line = root.querySelector<HTMLElement>(".anwyn-tree-line");
  const added: (() => void)[] = [];
  const listen = <K extends keyof WindowEventMap>(
    type: K,
    act: (event: WindowEventMap[K]) => void,
    options?: AddEventListenerOptions,
  ): void => {
    window.addEventListener(type, act, options);
    added.push(() => window.removeEventListener(type, act, options));
  };
  let lifted = false;
  let timer = 0;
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

  const stop = (): void => {
    clearTimeout(timer);
    clearTimeout(resting);
    for (const remove of added.splice(0)) remove();
    item.removeAttribute("data-anwyn-carried");
    root.removeAttribute("data-anwyn-carrying");
    show(null, "before");
  };
  const take = (): void => {
    lifted = true;
    window.getSelection()?.removeAllRanges();
    item.setAttribute("data-anwyn-carried", "");
    root.setAttribute("data-anwyn-carrying", "");
    on.lift();
  };
  const finish = (keep: boolean): void => {
    stop();
    if (!lifted) return;
    // The click that follows a drag is not a click on anything.
    const swallow = (event: Event): void => {
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener("click", swallow, true);
    setTimeout(() => window.removeEventListener("click", swallow, true), 0);
    on.end(keep ? place : null);
  };

  listen("pointermove", (event) => {
    if (event.pointerId !== start.pointerId) return;
    if (!lifted) {
      const far = Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY);
      if (touch) {
        if (far > STILL) stop();
        return;
      }
      if (far < SLOP) return;
      take();
    }
    over(event.clientX, event.clientY);
  });
  const up = (keep: boolean) => (event: PointerEvent) => {
    if (event.pointerId === start.pointerId) finish(keep);
  };
  listen("pointerup", up(true));
  listen("pointercancel", up(false));
  listen("blur", () => finish(false));
  listen(
    "keydown",
    (event) => {
      if (event.key !== "Escape" || !lifted) return;
      event.preventDefault();
      event.stopPropagation();
      finish(false);
    },
    { capture: true },
  );
  const hold = (event: Event): void => {
    if (lifted) event.preventDefault();
  };
  // Asked for before the finger's touch begins, or the browser won't let it stop the scrolling.
  listen("touchmove", hold, { passive: false });
  listen("contextmenu", hold);
  listen("dragstart", (event) => event.preventDefault());
  if (touch) timer = window.setTimeout(take, HOLD);

  return stop;
}
