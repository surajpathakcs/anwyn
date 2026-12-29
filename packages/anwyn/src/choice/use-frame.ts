import { useRef, type RefObject } from "react";
import { prefersReducedMotion } from "../internal/media";
import { useIsoLayoutEffect } from "../internal/ref";
import { boxIn, createDrawing, type Drawing } from "./draw";

interface Frame {
  drawing: Drawing;
  /** The card it lies on. */
  on: HTMLElement | null;
}

/** Lays the frame over the chosen card. Until it has, each card draws its own, so no script is needed. */
function place(grid: HTMLElement, frame: Frame): void {
  const card = grid.querySelector<HTMLInputElement>("input:checked")?.parentElement;
  const was = frame.on;
  frame.on = card?.offsetWidth ? card : null;
  // Appearing isn't a journey: it shows up where it belongs.
  const goes = !!was && !!frame.on && was !== frame.on && was.isConnected;
  grid.toggleAttribute("data-anwyn-jumps", goes || !grid.hasAttribute("data-anwyn-framed"));
  if (!card?.offsetWidth) {
    frame.drawing.stop();
    grid.removeAttribute("data-anwyn-framed");
    return;
  }
  const { x, y, width, height } = boxIn(grid, card);
  grid.style.setProperty("--anwyn-choice-x", `${x}px`);
  grid.style.setProperty("--anwyn-choice-y", `${y}px`);
  grid.style.setProperty("--anwyn-choice-w", `${width}px`);
  grid.style.setProperty("--anwyn-choice-h", `${height}px`);
  grid.setAttribute("data-anwyn-framed", "");
  if (goes && !prefersReducedMotion()) frame.drawing.go(was, card);
}

export function useFrame(grid: RefObject<HTMLElement | null>): () => void {
  const frame = useRef<Frame | null>(null);

  useIsoLayoutEffect(() => {
    // The first placing is done; later renders may move it.
    if (frame.current && grid.current) place(grid.current, frame.current);
  });

  useIsoLayoutEffect(() => {
    const el = grid.current;
    if (!el) return;
    const own: Frame = { drawing: createDrawing(el), on: null };
    frame.current = own;
    const move = (): void => place(el, own);
    move();
    let size = "";
    const watch = new ResizeObserver(() => {
      // The cards have moved from under the lines.
      const now = `${el.offsetWidth} ${el.offsetHeight}`;
      if (size && now !== size) own.drawing.stop();
      size = now;
      move();
    });
    watch.observe(el);
    // A form's reset changes the choice without a change event, after the event has passed.
    let later = 0;
    const reset = (): void => {
      later = window.setTimeout(move);
    };
    const form = el.closest("form");
    form?.addEventListener("reset", reset);
    return () => {
      watch.disconnect();
      own.drawing.stop();
      frame.current = null;
      window.clearTimeout(later);
      form?.removeEventListener("reset", reset);
    };
  }, [grid]);

  return () => {
    if (grid.current && frame.current) place(grid.current, frame.current);
  };
}
