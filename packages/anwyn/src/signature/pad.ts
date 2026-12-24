// Reads the hand on the pad and draws the live stroke, once a frame. No React.

import { createLoop } from "../internal/loop";
import { strokeOf, type Stroke } from "./drawing";
import { createPen, outline, type Pen, type Sample } from "./ink";

/** The pad's own units. Its shape on screen is the same, 5 to 2. */
export const PAD = { width: 500, height: 200 };
/** Points closer than this on screen are dropped (px). */
const GAP = 1.5;

export interface PadOptions {
  weight: () => number;
  off: () => boolean;
  done: (stroke: Stroke) => void;
}

/** `surface` takes the pointer; `live` is the path the stroke in hand is drawn into. */
export function createPad(surface: SVGSVGElement, live: SVGPathElement, options: PadOptions): { dispose: () => void } {
  let pen: Pen | null = null;
  let id = -1;
  /** Pad units for each screen pixel, and the pad's corner, taken when the stroke starts. */
  let unit = 1;
  let left = 0;
  let top = 0;

  const loop = createLoop({
    step: () => {
      if (pen) live.setAttribute("d", outline(pen.nibs));
      return false;
    },
  });

  const sample = (event: PointerEvent): Sample => ({
    x: (event.clientX - left) * unit,
    y: (event.clientY - top) * unit,
    t: event.timeStamp,
    pressure: event.pointerType === "pen" ? event.pressure : 0,
  });

  const end = (): void => {
    pen = null;
    live.removeAttribute("d");
    surface.parentElement?.removeAttribute("data-anwyn-drawing");
  };

  const onDown = (event: PointerEvent): void => {
    // One pointer at a time, so a resting palm draws nothing.
    if (pen || event.button !== 0 || options.off()) return;
    const box = surface.getBoundingClientRect();
    unit = 1 / (Math.min(box.width / PAD.width, box.height / PAD.height) || 1);
    left = box.left + (box.width - PAD.width / unit) / 2;
    top = box.top + (box.height - PAD.height / unit) / 2;
    id = event.pointerId;
    pen = createPen(options.weight(), GAP * unit);
    pen.add(sample(event));
    surface.setPointerCapture(id);
    surface.parentElement?.setAttribute("data-anwyn-drawing", "");
    event.preventDefault();
    loop.wake();
  };

  const onMove = (event: PointerEvent): void => {
    if (!pen || event.pointerId !== id) return;
    // Every place the hand passed between frames. Some browsers, and jsdom, have none to give.
    const passed = "getCoalescedEvents" in event ? event.getCoalescedEvents() : [];
    for (const each of passed.length ? passed : [event]) pen.add(sample(each));
    loop.wake();
  };

  const onUp = (event: PointerEvent): void => {
    if (!pen || event.pointerId !== id) return;
    pen.add(sample(event));
    const nibs = pen.finish();
    end();
    options.done(strokeOf(nibs));
  };

  const onCancel = (event: PointerEvent): void => {
    if (pen && event.pointerId === id) end();
  };
  const noMenu = (event: Event): void => event.preventDefault();

  surface.addEventListener("pointerdown", onDown);
  surface.addEventListener("pointermove", onMove);
  surface.addEventListener("pointerup", onUp);
  surface.addEventListener("pointercancel", onCancel);
  surface.addEventListener("contextmenu", noMenu);

  return {
    dispose() {
      end();
      loop.dispose();
      surface.removeEventListener("pointerdown", onDown);
      surface.removeEventListener("pointermove", onMove);
      surface.removeEventListener("pointerup", onUp);
      surface.removeEventListener("pointercancel", onCancel);
      surface.removeEventListener("contextmenu", noMenu);
    },
  };
}
