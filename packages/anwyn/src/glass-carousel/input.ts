// What moves the strip: a hand, a trackpad, the keys. No React.
import { createTrail, type Trail } from "../internal/throw";

/** A pointer that has gone this far sideways is dragging, not clicking (px). */
const SLOP = 5;
/** A trackpad this long without a word has been let go (ms). */
const QUIET = 130;

export interface Moves {
  /** Pressed. True if that stopped it moving, so that what follows isn't a click. */
  hold: () => boolean;
  /** Dragged this far to the right since it was pressed (px). */
  drag: (by: number) => void;
  /** Let go at this speed to the right (px/s). */
  release: (speed: number) => void;
  /** Scrolled this far to the right (px). */
  scroll: (by: number) => void;
  /** The scrolling has stopped. */
  scrolled: () => void;
  /** An arrow key: one to the left (-1) or right (1). */
  step: (by: -1 | 1) => void;
  /** To the first picture or the last. */
  end: (last: boolean) => void;
  /** A plain click on a picture. */
  pick: (card: Element) => void;
}

/** Listens until it's told to stop. */
export function listen(room: HTMLElement, moves: Moves): () => void {
  const ended = new window.AbortController();
  const { signal } = ended;
  let press: { id: number; x: number; trail: Trail; far: boolean } | null = null;
  let spent = false; // the click that follows belongs to a drag
  let quiet: ReturnType<typeof setTimeout> | undefined;

  const drop = (speed: number): void => {
    press = null;
    room.removeAttribute("data-anwyn-drag");
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
    moves.release(speed);
  };
  const onMove = (event: PointerEvent): void => {
    if (event.pointerId !== press?.id) return;
    const by = event.clientX - press.x;
    if (!press.far) {
      if (Math.abs(by) < SLOP) return;
      press.far = spent = true;
      room.setAttribute("data-anwyn-drag", "");
      // jsdom has no pointer capture.
      if ("setPointerCapture" in room) room.setPointerCapture(press.id);
    }
    press.trail.add(event.timeStamp, by);
    moves.drag(by);
  };
  const onUp = (event: PointerEvent): void => {
    if (event.pointerId !== press?.id) return;
    drop(event.type === "pointerup" && press.far ? press.trail.speed(event.timeStamp) : 0);
  };

  room.addEventListener(
    "pointerdown",
    (event) => {
      if (event.button !== 0 || press) return;
      clearTimeout(quiet);
      spent = moves.hold();
      press = { id: event.pointerId, x: event.clientX, trail: createTrail(event.timeStamp), far: false };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    },
    { signal },
  );
  // Or a drag selects words and carries pictures off.
  room.addEventListener("mousedown", (event) => event.button === 0 && event.preventDefault(), { signal });
  room.addEventListener("dragstart", (event) => event.preventDefault(), { signal });
  room.addEventListener(
    "click",
    (event) => {
      const byKey = event.detail === 0;
      if (spent && !byKey) {
        spent = false;
        event.preventDefault();
        event.stopPropagation();
      } else if (event.target instanceof Element && !event.target.closest("a")) {
        const card = event.target.closest("[data-card]");
        if (card) moves.pick(card);
      }
    },
    { signal, capture: true },
  );
  room.addEventListener(
    "wheel",
    (event) => {
      // Up and down, and zooming, belong to the page.
      if (event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      if (press) return;
      moves.scroll(event.deltaX * (event.deltaMode === 0 ? 1 : 32));
      clearTimeout(quiet);
      quiet = setTimeout(moves.scrolled, QUIET);
    },
    { signal, passive: false },
  );
  room.addEventListener(
    "keydown",
    (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key === "ArrowLeft") moves.step(-1);
      else if (event.key === "ArrowRight") moves.step(1);
      else if (event.key === "Home") moves.end(false);
      else if (event.key === "End") moves.end(true);
      else return;
      event.preventDefault();
    },
    { signal },
  );

  return () => {
    clearTimeout(quiet);
    if (press) drop(0);
    ended.abort();
  };
}
