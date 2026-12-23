import { useRef, type RefObject } from "react";
import { useIsoLayoutEffect } from "../internal/ref";

/** Lays the frame over the chosen card. Until it has, each card draws its own, so no script is needed. */
function place(grid: HTMLElement): void {
  const card = grid.querySelector<HTMLInputElement>("input:checked")?.parentElement;
  // Appearing isn't a journey: it shows up where it belongs.
  grid.toggleAttribute("data-anwyn-jumps", !grid.hasAttribute("data-anwyn-framed"));
  if (!card?.offsetWidth) {
    grid.removeAttribute("data-anwyn-framed");
    return;
  }
  grid.style.setProperty("--anwyn-choice-x", `${card.offsetLeft}px`);
  grid.style.setProperty("--anwyn-choice-y", `${card.offsetTop}px`);
  grid.style.setProperty("--anwyn-choice-w", `${card.offsetWidth}px`);
  grid.style.setProperty("--anwyn-choice-h", `${card.offsetHeight}px`);
  grid.setAttribute("data-anwyn-framed", "");
}

export function useFrame(grid: RefObject<HTMLElement | null>): () => void {
  const watched = useRef(false);

  useIsoLayoutEffect(() => {
    // The first placing is done; later renders may move it.
    if (watched.current && grid.current) place(grid.current);
  });

  useIsoLayoutEffect(() => {
    const el = grid.current;
    if (!el) return;
    const move = (): void => place(el);
    watched.current = true;
    move();
    const watch = new ResizeObserver(move);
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
      window.clearTimeout(later);
      form?.removeEventListener("reset", reset);
    };
  }, [grid]);

  return () => {
    if (grid.current) place(grid.current);
  };
}
