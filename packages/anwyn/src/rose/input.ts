// The pointer on and around the rose: where it is, and dragging or clicking the rose itself.
import { subscribeScrollFrame } from "../internal/scroll";
import { halt, turnBy, type Orbit } from "./orbit";

export interface InputOptions {
  /** With reduced motion the rose can't be dragged or clicked. */
  still: boolean;
  /** The pointer or the page moved, so a cached rectangle may be stale. */
  onMove: () => void;
  /** A press on the rose ended without becoming a drag. */
  onClick: () => void;
}

/**
 * Listens on the canvas straight away, and on the window only between `attach` and `detach`.
 * Drags turn `orbit`. `pointer` and `press` are live: read them each frame.
 */
export function createInput(canvas: HTMLCanvasElement, orbit: Orbit, { still, onMove, onClick }: InputOptions) {
  canvas.style.cursor = still ? "" : "grab";
  let lastDrag = 0;
  const press = { id: -1, x: 0, y: 0, dragging: false };
  const pointer = { x: 0, y: 0, vx: 0, vy: 0, active: false };

  const move = (e: PointerEvent) => {
    onMove();
    if (pointer.active) {
      pointer.vx += (e.clientX - pointer.x) * 0.3;
      pointer.vy += (e.clientY - pointer.y) * 0.3;
    }
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.active = true;
  };
  const leave = () => {
    pointer.active = false;
  };
  // A finger leaving the screen ends the touch; a mouse stays where it is.
  const release = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") leave();
  };
  // On the rose itself: drag to turn it, click to wither it.
  const down = (e: PointerEvent) => {
    if (still || e.button !== 0) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    Object.assign(press, { id: e.pointerId, x: e.clientX, y: e.clientY, dragging: false });
    halt(orbit);
    canvas.style.cursor = "grabbing";
  };
  const drag = (e: PointerEvent) => {
    if (e.pointerId !== press.id) return;
    const dx = e.clientX - press.x;
    const dy = e.clientY - press.y;
    if (!press.dragging && dx * dx + dy * dy < 36) return;
    press.dragging = true;
    press.x = e.clientX;
    press.y = e.clientY;
    turnBy(orbit, dx, dy);
    lastDrag = performance.now();
  };
  const up = (e: PointerEvent) => {
    if (e.pointerId !== press.id) return;
    if (!press.dragging) onClick();
    else if (performance.now() - lastDrag > 80) halt(orbit); // held still before letting go
    press.id = -1;
    press.dragging = false;
    canvas.style.cursor = "grab";
  };
  // Also where a touch ends up when the browser takes the swipe to scroll the page.
  const cancel = () => {
    press.id = -1;
    press.dragging = false;
    halt(orbit);
    canvas.style.cursor = "grab";
  };
  // Window listeners are only on while the rose is in view.
  let listening = false;
  let stopScrollWatch = (): void => {};
  const attach = () => {
    if (listening) return;
    listening = true;
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", leave);
    window.addEventListener("blur", leave);
    document.documentElement.addEventListener("pointerleave", leave);
    stopScrollWatch = subscribeScrollFrame(() => {
      onMove();
    });
  };
  const detach = () => {
    if (!listening) return;
    listening = false;
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", release);
    window.removeEventListener("pointercancel", leave);
    window.removeEventListener("blur", leave);
    document.documentElement.removeEventListener("pointerleave", leave);
    stopScrollWatch();
    leave();
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", drag);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", cancel);

  const dispose = () => {
    detach();
    canvas.style.cursor = "";
    canvas.removeEventListener("pointerdown", down);
    canvas.removeEventListener("pointermove", drag);
    canvas.removeEventListener("pointerup", up);
    canvas.removeEventListener("pointercancel", cancel);
  };

  return { pointer, press, attach, detach, dispose };
}
