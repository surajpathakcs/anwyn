// Keeps a textarea as tall as its words, gliding from one height to the next. No React.
import { prefersReducedMotion } from "../internal/media";

export interface Autosize {
  update: () => void;
  stop: () => void;
}

export function createAutosize(area: HTMLTextAreaElement): Autosize {
  const native = typeof CSS !== "undefined" && "supports" in CSS && CSS.supports("field-sizing", "content");
  let last = 0;
  let glide: Animation | null = null;

  const stop = (): void => {
    glide?.cancel();
    glide = null;
    area.style.overflow = "";
  };

  const measure = (): void => {
    const box = area.parentElement;
    if (native || !box) return;
    // The box holds its height meanwhile, so the page under it can't move.
    box.style.height = `${box.offsetHeight}px`;
    area.style.height = "0";
    area.style.height = `${area.scrollHeight}px`;
    box.style.height = "";
  };

  const update = (): void => {
    // Part way through a glide, the next one starts from where this one has got to.
    const from = glide?.playState === "running" ? area.offsetHeight : last;
    stop();
    measure();
    const to = area.offsetHeight;
    last = to;
    if (!from || from === to || prefersReducedMotion()) return;
    // Or the browser scrolls to the caret while there is not yet room for it.
    if (area.scrollHeight <= area.clientHeight) area.style.overflow = "clip";
    const next = area.animate(
      { height: [`${from}px`, `${to}px`] },
      { duration: 200, easing: "cubic-bezier(0.2, 0.9, 0.2, 1)" },
    );
    glide = next;
    next.finished.then(
      () => {
        if (glide === next) stop();
      },
      () => undefined,
    );
  };

  return { update, stop };
}
