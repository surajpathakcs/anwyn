// Everything a hand or a key does to the opened photo: swipe, pull, pinch, pan, zoom, and the quiet. No React.
import type { Size } from "../internal/box";
import { clamp } from "../internal/math";
import { createTrail, leaves, type Trail } from "../internal/throw";
import { hold, reach, resist, zoomAt, REST, type Point, type View } from "../internal/view";

/** A pointer that has gone this far is dragging, not tapping (px). */
const SLOP = 6;
/** Two taps this close in time (ms) and place (px) zoom. */
const DOUBLE = 320;
const NEAR = 30;
/** A sideways flick faster than this (px/s) goes on to the next. */
const FLICK = 400;
/** The chrome leaves after this long without a move or a key (ms). */
const QUIET = 2500;

export interface Gestures {
  /** Puts every photo back to its own size, as on arriving at another one. */
  reset: () => void;
  dispose: () => void;
}

export interface GestureOptions {
  dialog: HTMLDialogElement;
  at: () => { index: number; count: number };
  show: (index: number) => void;
  close: () => void;
}

type Mode = "none" | "swipe" | "pull" | "pan" | "pinch";

interface Press {
  start: Point;
  now: Point;
}

export function createGestures({ dialog, at, show, close }: GestureOptions): Gestures {
  const stage = dialog.querySelector<HTMLElement>(".anwyn-lightbox-stage") ?? dialog;
  const presses = new Map<number, Press>();
  let view: View = REST;
  let mode: Mode = "none";
  let from: View = REST;
  let offset = 0;
  let spread = 1;
  let middle: Point = { x: 0, y: 0 };
  let across: Trail = createTrail(0);
  let down: Trail = createTrail(0);
  let tap: { at: number; x: number; y: number } | null = null;
  let onPicture = false;
  let quiet: ReturnType<typeof setTimeout> | undefined;

  const picture = (): HTMLElement | null => dialog.querySelector("[data-anwyn-current] .anwyn-lightbox-picture");
  const sizes = (): { photo: Size; window: Size } => {
    const el = picture();
    return {
      photo: { width: el?.offsetWidth ?? 0, height: el?.offsetHeight ?? 0 },
      window: { width: stage.clientWidth, height: stage.clientHeight },
    };
  };
  /** A point as seen from the photo's resting middle, which is the window's. */
  const centred = (point: Point): Point => {
    const box = stage.getBoundingClientRect();
    return { x: point.x - box.left - box.width / 2, y: point.y - box.top - box.height / 2 };
  };
  const rtl = (): number => (getComputedStyle(dialog).direction === "rtl" ? -1 : 1);

  const draw = (next: View): void => {
    view = next;
    const el = picture();
    if (el)
      el.style.transform =
        next.scale === 1 && !next.x && !next.y
          ? ""
          : `translate(${String(next.x)}px, ${String(next.y)}px) scale(${String(next.scale)})`;
    dialog.toggleAttribute("data-anwyn-zoomed", next.scale > 1);
  };
  const zoom = (point: Point, scale: number): void => {
    const { photo, window } = sizes();
    draw(zoomAt(view, point, scale, photo, window));
  };
  const reset = (): void => {
    for (const el of dialog.querySelectorAll<HTMLElement>(".anwyn-lightbox-picture")) el.style.transform = "";
    view = REST;
    dialog.removeAttribute("data-anwyn-zoomed");
  };
  const go = (index: number): void => {
    const { index: here, count } = at();
    const to = clamp(index, 0, count - 1);
    if (to !== here) show(to);
  };

  const wake = (): void => {
    dialog.removeAttribute("data-anwyn-idle");
    clearTimeout(quiet);
    quiet = setTimeout(() => dialog.setAttribute("data-anwyn-idle", ""), QUIET);
  };

  const release = (): void => {
    for (const name of ["x", "y", "pull", "dim"]) {
      stage.style.removeProperty(`--anwyn-lightbox-${name}`);
      dialog.style.removeProperty(`--anwyn-lightbox-${name}`);
    }
    stage.removeAttribute("data-anwyn-held");
    dialog.removeAttribute("data-anwyn-held");
  };

  /** Where a photo still on its way is, so a hand can catch it there. */
  const caught = (): number => {
    const slide = dialog.querySelector("[data-anwyn-current]");
    return slide ? slide.getBoundingClientRect().left - stage.getBoundingClientRect().left : 0;
  };

  const begin = (next: Mode, time: number): void => {
    mode = next;
    from = view;
    across = createTrail(time);
    down = createTrail(time);
    stage.setAttribute("data-anwyn-held", "");
    dialog.setAttribute("data-anwyn-held", "");
    stage.removeAttribute("data-anwyn-thrown");
  };

  const pair = (): { spread: number; middle: Point } => {
    const [a, b] = [...presses.values()];
    return {
      spread: Math.hypot(a.now.x - b.now.x, a.now.y - b.now.y) || 1,
      middle: centred({ x: (a.now.x + b.now.x) / 2, y: (a.now.y + b.now.y) / 2 }),
    };
  };

  const onDown = (event: PointerEvent): void => {
    wake();
    if (event.button !== 0 || presses.size > 1) return;
    const point = { x: event.clientX, y: event.clientY };
    presses.set(event.pointerId, { start: point, now: point });
    // jsdom has no pointer capture.
    if ("setPointerCapture" in stage) stage.setPointerCapture(event.pointerId);
    if (presses.size === 1) {
      onPicture = event.target instanceof Element && !!event.target.closest(".anwyn-lightbox-picture");
      offset = caught();
      mode = "none";
      if (Math.abs(offset) > 1) {
        stage.style.setProperty("--anwyn-lightbox-x", `${String(offset)}px`);
        stage.setAttribute("data-anwyn-held", "");
      }
    } else {
      release();
      tap = null;
      begin("pinch", event.timeStamp);
      ({ spread, middle } = pair());
    }
  };

  const onMove = (event: PointerEvent): void => {
    wake();
    const press = presses.get(event.pointerId);
    if (!press) return;
    press.now = { x: event.clientX, y: event.clientY };
    const { photo, window } = sizes();
    if (mode === "pinch") {
      if (presses.size < 2) return;
      const now = pair();
      const scale = clamp((from.scale * now.spread) / spread, 0.7, 6);
      const by = scale / from.scale;
      draw({
        scale,
        x: now.middle.x - (middle.x - from.x) * by,
        y: now.middle.y - (middle.y - from.y) * by,
      });
      return;
    }
    const x = press.now.x - press.start.x;
    const y = press.now.y - press.start.y;
    if (mode === "none") {
      if (Math.hypot(x, y) < SLOP) return;
      tap = null;
      begin(view.scale > 1 ? "pan" : Math.abs(x) > Math.abs(y) ? "swipe" : "pull", event.timeStamp);
    }
    across.add(event.timeStamp, x);
    down.add(event.timeStamp, y);
    if (mode === "pan") {
      const limit = reach(photo, window, view.scale);
      draw({ scale: view.scale, x: resist(from.x + x, limit.x), y: resist(from.y + y, limit.y) });
    } else if (mode === "swipe") {
      const { index, count } = at();
      const total = offset + x;
      const forward = total * rtl() < 0;
      const ends = forward ? index >= count - 1 : index <= 0;
      stage.style.setProperty("--anwyn-lightbox-x", `${String(ends ? resist(total, 0) : total)}px`);
    } else {
      const far = Math.abs(y) / (window.height || 1);
      stage.style.setProperty("--anwyn-lightbox-y", `${String(y)}px`);
      stage.style.setProperty("--anwyn-lightbox-pull", String(1 - Math.min(0.35, far * 0.6)));
      dialog.style.setProperty("--anwyn-lightbox-dim", String(1 - clamp(far * 2) * 0.8));
    }
  };

  const tapped = (event: PointerEvent): void => {
    if (!onPicture) {
      close();
      return;
    }
    const again =
      tap && event.timeStamp - tap.at < DOUBLE && Math.hypot(event.clientX - tap.x, event.clientY - tap.y) < NEAR;
    if (!again) {
      tap = { at: event.timeStamp, x: event.clientX, y: event.clientY };
      return;
    }
    tap = null;
    zoom(centred({ x: event.clientX, y: event.clientY }), view.scale > 1 ? 1 : 2.5);
  };

  const onUp = (event: PointerEvent): void => {
    const press = presses.get(event.pointerId);
    if (!press) return;
    presses.delete(event.pointerId);
    const lifted = event.type === "pointerup";
    const was = mode;
    const { photo, window } = sizes();
    if (was === "pinch") {
      if (presses.size > 0) return;
      release();
      mode = "none";
      draw(hold(view, photo, window));
      return;
    }
    mode = "none";
    const x = press.now.x - press.start.x;
    const y = press.now.y - press.start.y;
    const vx = lifted ? across.speed(event.timeStamp) : 0;
    const vy = lifted ? down.speed(event.timeStamp) : 0;
    stage.setAttribute("data-anwyn-thrown", "");
    if (was === "pan") {
      release();
      draw(hold({ scale: view.scale, x: view.x + vx * 0.18, y: view.y + vy * 0.18 }, photo, window));
    } else if (was === "swipe") {
      const total = offset + x;
      const carried = total + vx * 0.18;
      const moves = Math.abs(vx) > FLICK ? Math.sign(vx) === Math.sign(total) : Math.abs(carried) > window.width / 2;
      // Turned first, then let go: both land in one style change, so it travels from under the finger.
      if (moves && lifted) go(at().index - Math.sign(total) * rtl());
      release();
    } else if (was === "pull") {
      if (lifted && leaves(Math.abs(y), vy * Math.sign(y), window.height * 0.6)) {
        // Left where it is: closing takes it from there.
        stage.removeAttribute("data-anwyn-held");
        dialog.removeAttribute("data-anwyn-held");
        close();
        // Kept open by whoever holds `open`: it goes back.
        setTimeout(() => {
          if (!dialog.hasAttribute("data-anwyn-leaving")) release();
        });
      } else release();
    } else {
      release();
      if (lifted) tapped(event);
    }
  };

  const onWheel = (event: WheelEvent): void => {
    wake();
    event.preventDefault();
    stage.removeAttribute("data-anwyn-thrown");
    if (event.ctrlKey) {
      // A trackpad's pinch arrives like this too.
      zoom(centred({ x: event.clientX, y: event.clientY }), view.scale * Math.exp(-clamp(event.deltaY, -40, 40) / 100));
    } else if (view.scale > 1) {
      const { photo, window } = sizes();
      draw(hold({ scale: view.scale, x: view.x - event.deltaX, y: view.y - event.deltaY }, photo, window));
    }
  };

  const onKey = (event: KeyboardEvent): void => {
    wake();
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const { index, count } = at();
    const side = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    const rise = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    const { photo, window } = sizes();
    if (view.scale > 1 && (side || rise)) {
      draw(hold({ scale: view.scale, x: view.x - side * 80, y: view.y - rise * 80 }, photo, window));
    } else if (side) go(index + side * rtl());
    else if (event.key === "Home") go(0);
    else if (event.key === "End") go(count - 1);
    else if (event.key === "+" || event.key === "=") zoom({ x: 0, y: 0 }, view.scale * 1.5);
    else if (event.key === "-") zoom({ x: 0, y: 0 }, view.scale / 1.5);
    else if (event.key === "0") draw(REST);
    else return;
    event.preventDefault();
  };

  stage.addEventListener("pointerdown", onDown);
  stage.addEventListener("pointerup", onUp);
  stage.addEventListener("pointercancel", onUp);
  stage.addEventListener("wheel", onWheel, { passive: false });
  dialog.addEventListener("pointermove", onMove);
  dialog.addEventListener("keydown", onKey);
  window.addEventListener("resize", reset);
  wake();

  return {
    reset,
    dispose() {
      clearTimeout(quiet);
      stage.removeEventListener("pointerdown", onDown);
      stage.removeEventListener("pointerup", onUp);
      stage.removeEventListener("pointercancel", onUp);
      stage.removeEventListener("wheel", onWheel);
      dialog.removeEventListener("pointermove", onMove);
      dialog.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", reset);
    },
  };
}
