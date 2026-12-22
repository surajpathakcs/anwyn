// One drag, from picking a row up to letting it go. No React.
import { createLoop } from "../internal/loop";
import { clamp } from "../internal/math";
import { rowsOf } from "./glide";
import { aside, landing, type Slot } from "./order";

/** How near the top or bottom of the window a drag starts to scroll it, and how fast at most (px, px/s). */
const EDGE = 72;
const SPEED = 900;

export interface Drag {
  move: (y: number) => void;
  /** Ends it and says where the row was let go. Its hand-made styles go too, so measure before. */
  end: () => { from: number; to: number };
}

export function createDrag(list: HTMLElement, from: number, startY: number): Drag {
  const rows = rowsOf(list);
  const slots: Slot[] = rows.map((row) => ({ top: row.offsetTop, height: row.offsetHeight }));
  const startScroll = window.scrollY;
  let y = startY;
  let to = from;

  const draw = (): void => {
    const by = y - startY + window.scrollY - startScroll;
    to = landing(slots, from, by);
    rows.forEach((row, i) => {
      // Not `transform`: the held row's `scale` would stretch it, and the row would drift from the hand.
      row.style.translate = `0px ${i === from ? by : aside(slots, i, from, to)}px`;
    });
  };
  const scroller = createLoop({
    step(dt) {
      const near = clamp((EDGE - y) / EDGE) - clamp((y - (window.innerHeight - EDGE)) / EDGE);
      if (near === 0) return false;
      const was = window.scrollY;
      window.scrollBy({ top: -near * SPEED * dt, behavior: "instant" });
      if (window.scrollY === was) return false;
      draw();
      return true;
    },
  });

  list.setAttribute("data-anwyn-dragging", "");
  rows[from].setAttribute("data-anwyn-held", "");
  return {
    move(next) {
      y = next;
      draw();
      scroller.wake();
    },
    end() {
      scroller.dispose();
      list.removeAttribute("data-anwyn-dragging");
      rows[from].removeAttribute("data-anwyn-held");
      for (const row of rows) row.style.translate = "";
      return { from, to };
    },
  };
}
