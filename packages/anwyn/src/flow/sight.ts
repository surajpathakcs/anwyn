// What part of the sheet is seen: moved with a drag, zoomed with a wheel or two fingers. No React, so moving about draws
// nothing again.
import { prefersReducedMotion } from "../internal/media";
import type { Point } from "./layout";
import { fit, READABLE, reveal, zoom, type Box, type Sight } from "./line";

export interface SightTools {
  /** Where a place in the window is on the sheet. */
  toSheet: (clientX: number, clientY: number) => Point;
  zoomBy: (by: number) => void;
  showAll: () => void;
  /** Brings a box into the window, if it isn't. */
  show: (box: Box) => void;
  /** What there is has changed: it goes on showing it from the start, unless the visitor has moved it. */
  refresh: () => void;
  dispose: () => void;
}

export interface Seen {
  /** Around every step, or null when there are none. */
  all: Box | null;
  isRight: boolean;
}

export function createSight(el: HTMLElement, layer: HTMLElement, seen: () => Seen): SightTools {
  let sight: Sight = { x: 28, y: 28, scale: 1 };
  /** Whether the visitor has moved it. Until then it shows everything, or as much as can be read. */
  let touched = false;

  const put = (next: Sight, glide = false): void => {
    sight = next;
    layer.toggleAttribute("data-anwyn-glide", glide && !prefersReducedMotion());
    layer.style.transform = `translate(${String(next.x)}px, ${String(next.y)}px) scale(${String(next.scale)})`;
    el.style.setProperty("--anwyn-flow-scale", String(next.scale));
    el.style.setProperty("--anwyn-flow-at", `${String(next.x)}px ${String(next.y)}px`);
  };
  const look = (glide: boolean, least?: number): void => {
    const { all, isRight } = seen();
    if (!all || !el.clientWidth) return;
    // Going down, its end would be under the buttons.
    const height = el.clientHeight - (isRight ? 0 : 44);
    put(fit(all, { width: el.clientWidth, height }, isRight, least), glide);
  };
  const showAll = (): void => {
    touched = true;
    look(true);
  };
  const refresh = (): void => {
    if (!touched) look(false, READABLE);
  };
  const resized = new ResizeObserver(refresh);
  resized.observe(el);

  const at = (event: { clientX: number; clientY: number }): Point => {
    const box = el.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  // A plain wheel scrolls the page, as everywhere. With Ctrl, which is also what a pinch on a trackpad sends, it zooms.
  const onWheel = (event: WheelEvent): void => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    touched = true;
    const by = event.deltaMode ? event.deltaY * 16 : event.deltaY;
    put(zoom(sight, at(event), Math.exp(-Math.max(-60, Math.min(60, by)) / 160)));
  };

  const down = new Map<number, Point>();
  const onDown = (event: PointerEvent): void => {
    const target = event.target as Element;
    const isSheet = !target.closest("[data-anwyn-flow-step], button");
    // A second finger zooms wherever it lands; the first has to be on the sheet.
    if (event.button > 1 || !(isSheet || event.button === 1 || (event.pointerType === "touch" && down.size === 1)))
      return;
    if (event.button === 1) event.preventDefault();
    down.set(event.pointerId, at(event));
    el.setPointerCapture(event.pointerId);
    el.toggleAttribute("data-anwyn-held", true);
  };
  const onMove = (event: PointerEvent): void => {
    const was = down.get(event.pointerId);
    if (!was) return;
    const now = at(event);
    const other = [...down].find(([id]) => id !== event.pointerId)?.[1];
    down.set(event.pointerId, now);
    touched = true;
    const { x, y, scale } = sight;
    if (!other) {
      put({ x: x + now.x - was.x, y: y + now.y - was.y, scale });
      return;
    }
    // Two fingers: each moves the middle by half, and the zoom by how far apart they are.
    const middle = { x: (now.x + other.x) / 2, y: (now.y + other.y) / 2 };
    const moved = { scale, x: x + (now.x - was.x) / 2, y: y + (now.y - was.y) / 2 };
    const apart = (point: Point): number => Math.max(20, Math.hypot(point.x - other.x, point.y - other.y));
    put(zoom(moved, middle, apart(now) / apart(was)));
  };
  const onUp = (event: PointerEvent): void => {
    down.delete(event.pointerId);
    if (!down.size) el.removeAttribute("data-anwyn-held");
  };
  el.addEventListener("wheel", onWheel, { passive: false });
  el.addEventListener("pointerdown", onDown);
  el.addEventListener("pointermove", onMove);
  el.addEventListener("pointerup", onUp);
  el.addEventListener("pointercancel", onUp);

  return {
    toSheet: (clientX, clientY) => {
      const box = el.getBoundingClientRect();
      return { x: (clientX - box.left - sight.x) / sight.scale, y: (clientY - box.top - sight.y) / sight.scale };
    },
    zoomBy: (by) => {
      touched = true;
      put(zoom(sight, { x: el.clientWidth / 2, y: el.clientHeight / 2 }, by), true);
    },
    showAll,
    show: (box) => {
      const next = reveal(sight, box, { width: el.clientWidth, height: el.clientHeight });
      if (next.x === sight.x && next.y === sight.y) return;
      touched = true;
      put(next, true);
    },
    refresh,
    dispose: () => {
      resized.disconnect();
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
    },
  };
}
