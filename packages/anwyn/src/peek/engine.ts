// Puts the floating frame in the top layer and moves it. No React.
import { createLoop } from "../internal/loop";
import { atRowEnd, besidePointer, keepInside, type Point, type Size } from "./place";
import { follow, leanFor, type Body } from "./spring";

export type Anchor = { pointer: Point } | { row: Element };

export interface Float {
  /** Opens the frame by the anchor, or takes the open one there. `shape` is height over width. */
  show(anchor: Anchor, shape: number): void;
  /** The pointer has moved. */
  point(pointer: Point): void;
  hide(): void;
  dispose(): void;
}

export function createFloat(frame: HTMLElement, card: HTMLElement, still: () => boolean): Float {
  const body: Body = { x: 0, y: 0, vx: 0, vy: 0 };
  let to: Point = { x: 0, y: 0 };
  let size: Size = { width: 0, height: 0 };
  let gap = 24;
  let rtl = false;
  let open = false;
  let on = false;

  const view = (): Size => ({
    width: document.documentElement.clientWidth || window.innerWidth,
    height: document.documentElement.clientHeight || window.innerHeight,
  });
  const draw = (): void => {
    const at = keepInside(body, size, view());
    frame.style.translate = `${at.x}px ${at.y}px`;
    card.style.rotate = `${leanFor(body.vx)}deg`;
  };
  const rest = (): void => {
    Object.assign(body, { ...to, vx: 0, vy: 0 });
    draw();
  };
  const loop = createLoop({
    step: (dt) => {
      const moving = follow(body, to, dt);
      draw();
      return moving;
    },
  });
  const go = (): void => {
    if (still()) rest();
    else loop.wake();
  };
  const close = (): void => {
    if (!open) return;
    open = false;
    if ("hidePopover" in frame) frame.hidePopover();
  };
  const faded = (event: TransitionEvent): void => {
    if (!on && event.target === card && event.propertyName === "opacity") close();
  };
  card.addEventListener("transitionend", faded);

  return {
    show(anchor, shape) {
      const fresh = !open;
      if (fresh) {
        open = true;
        if ("showPopover" in frame) frame.showPopover();
      }
      on = true;
      const style = getComputedStyle(frame);
      rtl = style.direction === "rtl";
      gap = (parseFloat(style.fontSize) || 16) * 1.5;
      const width = frame.offsetWidth;
      size = { width, height: width * shape };
      to =
        "pointer" in anchor
          ? besidePointer(anchor.pointer, size, view(), gap, rtl)
          : atRowEnd(anchor.row.getBoundingClientRect(), size, view(), rtl);
      if (fresh) {
        rest();
        // Laid out once while clear, so that it has somewhere to open from.
        card.getBoundingClientRect();
      } else go();
      frame.dataset.anwynOn = "";
    },
    point(pointer) {
      if (!on) return;
      to = besidePointer(pointer, size, view(), gap, rtl);
      go();
    },
    hide() {
      on = false;
      delete frame.dataset.anwynOn;
      // Nothing fades when motion is off, so nothing would say it had finished.
      if (still()) close();
    },
    dispose() {
      on = false;
      delete frame.dataset.anwynOn;
      card.removeEventListener("transitionend", faded);
      loop.dispose();
      close();
    },
  };
}
