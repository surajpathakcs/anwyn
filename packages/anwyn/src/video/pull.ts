// Pulls an open film down with a finger: let go far or fast enough and it leaves. No React.
import { clamp } from "../internal/math";
import { createTrail, leaves, type Trail } from "../internal/throw";

/** A finger that has gone this far is dragging, not tapping (px). */
const SLOP = 8;

/** Listens on `stage`. `close` is called with the film left where the finger let go. */
export function createPull(dialog: HTMLElement, stage: HTMLElement, close: () => void): { dispose: () => void } {
  let from: { id: number; y: number; x: number } | null = null;
  let trail: Trail | null = null;

  const draw = (y: number): void => {
    const far = Math.abs(y) / (window.innerHeight || 1);
    stage.style.setProperty("--y", `${String(y)}px`);
    stage.style.setProperty("--pull", String(1 - Math.min(0.35, far * 0.6)));
    dialog.style.setProperty("--dim", String(1 - clamp(far * 2) * 0.8));
  };
  const onDown = (event: PointerEvent): void => {
    const onBar = event.target instanceof Element && !!event.target.closest("button, [role=slider], input");
    if (event.pointerType === "mouse" || from || onBar) return;
    from = { id: event.pointerId, x: event.clientX, y: event.clientY };
  };
  const onMove = (event: PointerEvent): void => {
    if (event.pointerId !== from?.id) return;
    const y = event.clientY - from.y;
    if (!trail) {
      if (Math.hypot(event.clientX - from.x, y) < SLOP) return;
      trail = createTrail(event.timeStamp);
      stage.setAttribute("data-anwyn-held", "");
      stage.setPointerCapture(event.pointerId);
    }
    trail.add(event.timeStamp, y);
    draw(y);
  };
  const onUp = (event: PointerEvent): void => {
    if (event.pointerId !== from?.id) return;
    const y = event.clientY - from.y;
    const speed = trail?.speed(event.timeStamp) ?? 0;
    const pulled = trail !== null;
    from = trail = null;
    if (!pulled) return;
    // Left where it is, if it's going: growing back takes it from there.
    if (event.type === "pointerup" && leaves(Math.abs(y), speed * Math.sign(y), window.innerHeight * 0.6)) close();
    else letGo(dialog, stage);
  };

  stage.addEventListener("pointerdown", onDown);
  stage.addEventListener("pointermove", onMove);
  stage.addEventListener("pointerup", onUp);
  stage.addEventListener("pointercancel", onUp);
  return {
    dispose() {
      stage.removeEventListener("pointerdown", onDown);
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerup", onUp);
      stage.removeEventListener("pointercancel", onUp);
    },
  };
}

function clear(dialog: HTMLElement, stage: HTMLElement): void {
  stage.style.removeProperty("--y");
  stage.style.removeProperty("--pull");
  dialog.style.removeProperty("--dim");
}

/** Lets it glide back to the middle. */
function letGo(dialog: HTMLElement, stage: HTMLElement): void {
  stage.removeAttribute("data-anwyn-held");
  clear(dialog, stage);
}

/** Puts it in the middle at once. Call what it returns to let it glide again. */
export function settle(dialog: HTMLElement, stage: HTMLElement): () => void {
  stage.setAttribute("data-anwyn-held", "");
  clear(dialog, stage);
  return () => stage.removeAttribute("data-anwyn-held");
}
