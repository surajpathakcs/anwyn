// Dragging the bar, pressing its rail, and turning the wheel over it. No React.
import { prefersReducedMotion } from "../internal/media";
import { barOn, roomIn, scrollFor } from "./measure";
import { goTo, reachOf, type Way } from "./reach";

interface Options {
  root: HTMLElement;
  viewport: HTMLElement;
  rail: HTMLElement;
  way: Way;
}

/** A line of the wheel, where it counts in lines (px). */
const LINE = 16;

export function holdBar({ root, viewport, rail, way }: Options): () => void {
  let drag: AbortController | null = null;

  const onDown = (event: PointerEvent): void => {
    if (event.button !== 0) return;
    event.preventDefault(); // no selecting, and the focus stays where it is
    drag?.abort();
    const stop = new AbortController();
    drag = stop;

    /** How far along the rail the pointer is, from where scrolling starts. */
    const along = ({ clientX, clientY }: PointerEvent): number => {
      const box = rail.getBoundingClientRect();
      if (way === "y") return clientY - box.top;
      return getComputedStyle(viewport).direction === "rtl" ? box.right - clientX : clientX - box.left;
    };
    const railSize = (): number => (way === "y" ? rail.clientHeight : rail.clientWidth);
    // Measured each time: there may be more to scroll than when it was taken hold of.
    const put = (px: number, behavior: ScrollBehavior): void => {
      const reach = reachOf(viewport, way);
      goTo(viewport, way, scrollFor(px, barOn(railSize(), reach).travel, reach), behavior);
    };

    const reach = reachOf(viewport, way);
    const { length, travel } = barOn(railSize(), reach);
    const start = (reach.at / Math.max(1, roomIn(reach))) * travel;
    const pressed = along(event);
    const isOnBar = pressed >= start && pressed <= start + length;
    const grip = isOnBar ? pressed - start : length / 2;
    if (!isOnBar) put(pressed - grip, prefersReducedMotion() ? "instant" : "smooth");

    root.dataset.anwynHeld = way;
    const { signal } = stop;
    signal.addEventListener("abort", () => delete root.dataset.anwynHeld);
    window.addEventListener(
      "pointermove",
      (move) => {
        if (move.pointerId !== event.pointerId) return;
        // Let go over an iframe, which keeps the release to itself.
        if (move.buttons === 0) stop.abort();
        else if (along(move) !== pressed || isOnBar) put(along(move) - grip, "instant");
      },
      { signal },
    );
    const end = (up: PointerEvent): void => {
      if (up.pointerId === event.pointerId) stop.abort();
    };
    window.addEventListener("pointerup", end, { signal });
    window.addEventListener("pointercancel", end, { signal });
  };

  // The rail lies beside the scroller, not in it, so a wheel over it has to be passed on.
  const onWheel = (event: WheelEvent): void => {
    if (event.ctrlKey) return; // zooming
    const unit = event.deltaMode === 1 ? LINE : event.deltaMode === 2 ? viewport.clientHeight : 1;
    const { scrollTop, scrollLeft } = viewport;
    const [x, y] = event.shiftKey && !event.deltaX ? [event.deltaY, 0] : [event.deltaX, event.deltaY];
    viewport.scrollBy({ left: x * unit, top: y * unit, behavior: "instant" });
    // At the end, the page takes over.
    if (viewport.scrollTop !== scrollTop || viewport.scrollLeft !== scrollLeft) event.preventDefault();
  };

  rail.addEventListener("pointerdown", onDown);
  rail.addEventListener("wheel", onWheel, { passive: false });
  return () => {
    drag?.abort();
    rail.removeEventListener("pointerdown", onDown);
    rail.removeEventListener("wheel", onWheel);
  };
}
