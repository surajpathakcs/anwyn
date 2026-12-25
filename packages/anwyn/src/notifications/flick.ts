// A row taken sideways. A press that goes up or down is a scroll, and one that has moved at all isn't a click.
import { createTrail, type Trail } from "../internal/throw";

/** How far before the direction is decided, the share of the width that removes, and a throw's speed (px/s). */
const DECIDE = 8;
const FAR = 0.4;
const THROWN = 500;

export function createFlick(front: HTMLElement, onAway: () => void): () => void {
  let drag: { id: number; x: number; y: number; from: number; way: "x" | "y" | null; trail: Trail } | null = null;
  let moved = false;

  const put = (x: number | null): void => {
    front.style.translate = x === null ? "" : `${x}px`;
  };
  const down = (event: PointerEvent): void => {
    moved = false;
    if (drag || event.button !== 0 || (event.target as Element).closest("input, textarea, select")) return;
    // From where it is now, so one on its way back can be caught.
    const from = parseFloat(getComputedStyle(front).translate) || 0;
    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      from,
      way: null,
      trail: createTrail(event.timeStamp),
    };
  };
  const move = (event: PointerEvent): void => {
    if (event.pointerId !== drag?.id) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.way) {
      if (event.pointerType === "mouse" && event.buttons === 0) drag = null;
      if (!drag || Math.max(Math.abs(dx), Math.abs(dy)) < DECIDE) return;
      drag.way = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      moved = true;
      if (drag.way === "y") return;
      if ("setPointerCapture" in front) front.setPointerCapture(drag.id);
      front.setAttribute("data-dragging", "");
      window.getSelection()?.removeAllRanges();
    }
    if (drag.way === "y") return;
    drag.trail.add(event.timeStamp, dx);
    put(drag.from + dx);
  };
  const up = (event: PointerEvent): void => {
    if (event.pointerId !== drag?.id) return;
    const { way, from, x, trail } = drag;
    drag = null;
    if (way !== "x") return;
    front.removeAttribute("data-dragging");
    const at = from + event.clientX - x;
    const speed = trail.speed(event.timeStamp) * Math.sign(at);
    const away =
      event.type !== "pointercancel" &&
      speed > -THROWN &&
      (Math.abs(at) > front.offsetWidth * FAR || (speed > THROWN && Math.abs(at) > 40));
    put(null);
    if (away) {
      front.style.setProperty("--anwyn-notifications-away", `${Math.sign(at) * 100}%`);
      onAway();
    }
  };
  const click = (event: MouseEvent): void => {
    if (!moved || event.detail === 0) return;
    moved = false;
    event.preventDefault();
    event.stopPropagation();
  };
  const carry = (event: Event): void => event.preventDefault();

  front.addEventListener("pointerdown", down);
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  front.addEventListener("click", click, true);
  front.addEventListener("dragstart", carry);
  return () => {
    front.removeEventListener("pointerdown", down);
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
    front.removeEventListener("click", click, true);
    front.removeEventListener("dragstart", carry);
  };
}
