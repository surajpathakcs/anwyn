import { DEG } from "../internal/math";

/** Px a hand may shake and still have pressed, and what it takes to tell which way a finger is going. */
const SLOP = 4;
const FINGER = 10;
/** A hand still for this long (ms) before it lets go had stopped: it's no push. */
const PAUSE = 80;

export interface Hand {
  /** The radius of the world on the page, in px. */
  radius(): number;
  hit(x: number, y: number): number;
  hold(): void;
  move(lat: number, lng: number): void;
  release(lat: number, lng: number): void;
  /** A press without a drag: on a place, or -1. */
  press(place: number): void;
}

/**
 * Turns presses and drags over the world into degrees. The page keeps a finger's way up and down (`touch-action:
 * pan-y`), and the browser only says so with a cancel once it has begun: a finger that starts that way is let go here.
 */
export function followHand({ stage, ball }: { stage: HTMLElement; ball: HTMLElement }, hand: Hand): () => void {
  let id = -1;
  let dragging = false;
  let start = { x: 0, y: 0 };
  let last = { x: 0, y: 0, at: 0 };
  let speed = { x: 0, y: 0 };

  const local = (e: PointerEvent): [number, number] => {
    const box = stage.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top];
  };
  const over = (e: PointerEvent): boolean => {
    const box = ball.getBoundingClientRect();
    const x = e.clientX - box.left - box.width / 2;
    return Math.hypot(x, e.clientY - box.top - box.height / 2) <= hand.radius();
  };

  const down = (e: PointerEvent): void => {
    if (!e.isPrimary || e.button !== 0) return;
    if (!over(e) && hand.hit(...local(e)) < 0) return;
    id = e.pointerId;
    dragging = false;
    start = { x: e.clientX, y: e.clientY };
    last = { ...start, at: e.timeStamp };
    speed = { x: 0, y: 0 };
  };
  const move = (e: PointerEvent): void => {
    if (id < 0) {
      if (e.pointerType === "mouse") stage.toggleAttribute("data-anwyn-hit", hand.hit(...local(e)) >= 0);
      return;
    }
    if (e.pointerId !== id) return;
    // Let go somewhere else, before it was a drag.
    if (e.buttons === 0) {
      end(e);
      return;
    }
    if (!dragging) {
      const [dx, dy] = [e.clientX - start.x, e.clientY - start.y];
      const mouse = e.pointerType === "mouse";
      if (Math.hypot(dx, dy) < (mouse ? SLOP : FINGER)) return;
      if (!mouse && Math.abs(dy) >= Math.abs(dx)) {
        id = -1;
        return;
      }
      dragging = true;
      stage.setPointerCapture(id);
      stage.setAttribute("data-anwyn-held", "");
      hand.hold();
      // From here, not from where it was pressed: it doesn't jump by the slop.
      last = { x: e.clientX, y: e.clientY, at: e.timeStamp };
      return;
    }
    const turn = 1 / (hand.radius() * DEG || 1);
    const [dx, dy] = [e.clientX - last.x, e.clientY - last.y];
    const dt = Math.max(1, e.timeStamp - last.at) / 1000;
    const mix = 1 - Math.exp(-dt / 0.04);
    speed = { x: speed.x + (dx / dt - speed.x) * mix, y: speed.y + (dy / dt - speed.y) * mix };
    last = { x: e.clientX, y: e.clientY, at: e.timeStamp };
    hand.move(dy * turn, -dx * turn);
  };
  const end = (e: PointerEvent): void => {
    if (e.pointerId !== id) return;
    id = -1;
    stage.removeAttribute("data-anwyn-held");
    if (dragging) {
      const turn = e.timeStamp - last.at > PAUSE || e.type === "pointercancel" ? 0 : 1 / (hand.radius() * DEG || 1);
      hand.release(speed.y * turn, -speed.x * turn);
    } else if (e.type === "pointerup") hand.press(hand.hit(...local(e)));
    dragging = false;
  };

  stage.addEventListener("pointerdown", down);
  stage.addEventListener("pointermove", move);
  stage.addEventListener("pointerup", end);
  stage.addEventListener("pointercancel", end);
  return () => {
    stage.removeEventListener("pointerdown", down);
    stage.removeEventListener("pointermove", move);
    stage.removeEventListener("pointerup", end);
    stage.removeEventListener("pointercancel", end);
    stage.removeAttribute("data-anwyn-held");
    stage.removeAttribute("data-anwyn-hit");
  };
}
