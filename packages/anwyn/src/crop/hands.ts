// Reading the hand: drag, throw, pinch, double tap and wheel.

import { clamp } from "../internal/math";
import { createTrail, type Trail } from "../internal/throw";
import { resist, type Point, type View } from "../internal/view";
import { unresist } from "./area";

/** A pointer that has gone this far is dragging, not tapping (px). */
const SLOP = 6;
/** Two taps this close in time (ms) and place (px) zoom. */
const DOUBLE = 320;
const NEAR = 30;

/** What a hand may ask of the photo. Points are from the frame's middle. */
export interface HandVerbs {
  ready: () => boolean;
  view: () => View;
  /** Puts it there and draws it. */
  move: (view: View) => void;
  limits: (scale: number) => Point;
  maxZoom: () => number;
  /** Stops whatever moves by itself. */
  stop: () => void;
  zoom: (at: Point, scale: number) => void;
  tapZoom: (at: Point) => void;
  unstretch: (at: Point) => boolean;
  fling: (speed: Point) => void;
  goBack: () => void;
  /** A hand is moving the photo. */
  hand: () => void;
  /** It may have stopped. */
  rest: () => void;
}

export interface Hands {
  holding: () => boolean;
  /** Drops every pointer and tap, for another photo. */
  forget: () => void;
  dispose: () => void;
}

interface Press {
  start: Point;
  now: Point;
}

export function createHands(stage: HTMLElement, photo: HandVerbs): Hands {
  const presses = new Map<number, Press>();
  let from: View = photo.view();
  let spread = 1;
  let middle: Point = { x: 0, y: 0 };
  /** Where a pinch's middle was last. */
  let pinched: Point = middle;
  let across: Trail = createTrail(0);
  let down: Trail = createTrail(0);
  let dragging = false;
  let tap: { at: number; x: number; y: number } | null = null;

  /** A point as seen from the frame's middle, which is the stage's. */
  const centred = (point: Point): Point => {
    const box = stage.getBoundingClientRect();
    return { x: point.x - box.left - box.width / 2, y: point.y - box.top - box.height / 2 };
  };
  const pair = (): { spread: number; middle: Point } => {
    const [a, b] = [...presses.values()];
    return {
      spread: Math.hypot(a.now.x - b.now.x, a.now.y - b.now.y) || 1,
      middle: centred({ x: (a.now.x + b.now.x) / 2, y: (a.now.y + b.now.y) / 2 }),
    };
  };
  /** Takes the photo as it is now, to move it from there. */
  const grab = (time: number): void => {
    const view = photo.view();
    const limit = photo.limits(view.scale);
    from = { scale: view.scale, x: unresist(view.x, limit.x), y: unresist(view.y, limit.y) };
    for (const press of presses.values()) press.start = press.now;
    across = createTrail(time);
    down = createTrail(time);
  };

  const onDown = (event: PointerEvent): void => {
    stage.setAttribute("data-anwyn-pointed", "");
    if (!photo.ready() || event.button !== 0 || presses.size > 1) return;
    photo.stop();
    const point = { x: event.clientX, y: event.clientY };
    presses.set(event.pointerId, { start: point, now: point });
    // jsdom has no pointer capture.
    if ("setPointerCapture" in stage) stage.setPointerCapture(event.pointerId);
    dragging = false;
    if (presses.size === 1) grab(event.timeStamp);
    else {
      tap = null;
      from = photo.view();
      ({ spread, middle } = pair());
      pinched = middle;
      photo.hand();
    }
  };

  const onMove = (event: PointerEvent): void => {
    const press = presses.get(event.pointerId);
    if (!press) return;
    press.now = { x: event.clientX, y: event.clientY };
    if (presses.size > 1) {
      const now = pair();
      pinched = now.middle;
      const max = photo.maxZoom();
      const wanted = (from.scale * now.spread) / spread;
      // Past either end it only stretches a little.
      const scale = wanted > max ? max + (wanted - max) / 4 : wanted < 1 ? Math.max(0.8, 1 - (1 - wanted) / 3) : wanted;
      const by = scale / from.scale;
      const limit = photo.limits(scale);
      photo.move({
        scale,
        x: resist(now.middle.x - (middle.x - from.x) * by, limit.x),
        y: resist(now.middle.y - (middle.y - from.y) * by, limit.y),
      });
      return;
    }
    const x = press.now.x - press.start.x;
    const y = press.now.y - press.start.y;
    if (!dragging) {
      if (Math.hypot(x, y) < SLOP) return;
      dragging = true;
      tap = null;
      photo.hand();
    }
    across.add(event.timeStamp, x);
    down.add(event.timeStamp, y);
    const { scale } = photo.view();
    const limit = photo.limits(scale);
    photo.move({ scale, x: resist(from.x + x, limit.x), y: resist(from.y + y, limit.y) });
  };

  const tapped = (event: PointerEvent): void => {
    const again =
      tap && event.timeStamp - tap.at < DOUBLE && Math.hypot(event.clientX - tap.x, event.clientY - tap.y) < NEAR;
    if (!again) {
      tap = { at: event.timeStamp, x: event.clientX, y: event.clientY };
      return;
    }
    tap = null;
    photo.tapZoom(centred({ x: event.clientX, y: event.clientY }));
  };

  const onUp = (event: PointerEvent): void => {
    if (!presses.delete(event.pointerId)) return;
    const lifted = event.type === "pointerup";
    if (presses.size > 0) {
      dragging = true;
      grab(event.timeStamp);
      return;
    }
    if (!photo.unstretch(pinched)) {
      if (dragging)
        photo.fling(lifted ? { x: across.speed(event.timeStamp), y: down.speed(event.timeStamp) } : { x: 0, y: 0 });
      else {
        if (lifted) tapped(event);
        // Caught part way past an edge and let go: it still has to go back.
        photo.goBack();
      }
    }
    dragging = false;
    photo.rest();
  };

  const onWheel = (event: WheelEvent): void => {
    if (!photo.ready() || (!event.ctrlKey && document.activeElement !== stage)) return;
    event.preventDefault();
    const lines = event.deltaMode === 1 ? 16 : 1;
    // A pinch on a trackpad sends small figures, a wheel's notch large ones.
    const by = Math.exp(-clamp(event.deltaY * lines, -40, 40) / (event.ctrlKey ? 100 : 300));
    photo.hand();
    photo.zoom(centred({ x: event.clientX, y: event.clientY }), photo.view().scale * by);
    photo.rest();
  };

  stage.addEventListener("pointerdown", onDown);
  stage.addEventListener("pointermove", onMove);
  stage.addEventListener("pointerup", onUp);
  stage.addEventListener("pointercancel", onUp);
  stage.addEventListener("wheel", onWheel, { passive: false });

  return {
    holding: () => presses.size > 0,
    forget() {
      presses.clear();
      tap = null;
      dragging = false;
    },
    dispose() {
      stage.removeEventListener("pointerdown", onDown);
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerup", onUp);
      stage.removeEventListener("pointercancel", onUp);
      stage.removeEventListener("wheel", onWheel);
    },
  };
}
