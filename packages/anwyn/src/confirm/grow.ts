// Grows the question out of what was pressed, and back into it.
import { prefersReducedMotion } from "../internal/media";

const ID = "anwyn-confirm";

/** Resolves when it has arrived, or left. Never later than it should have. */
export function grow(dialog: HTMLElement, from: Element | null, way: "in" | "out"): Promise<void> {
  if (!("animate" in dialog) || prefersReducedMotion()) return Promise.resolve();
  const { translate, scale, opacity } = getComputedStyle(dialog);
  const running = dialog.getAnimations().filter((move) => move.id === ID);
  const now = running.length ? { translate, scale, opacity } : null;
  for (const move of running) move.cancel();

  const home = dialog.getBoundingClientRect();
  const box = from?.isConnected ? from.getBoundingClientRect() : null;
  const away = box?.width
    ? {
        translate: `${box.left + box.width / 2 - home.left - home.width / 2}px ${box.top + box.height / 2 - home.top - home.height / 2}px`,
        scale: "0.3",
        opacity: "0",
      }
    : { translate: "0px 1rem", scale: "0.96", opacity: "0" };
  const here = { translate: "0px 0px", scale: "1", opacity: "1" };
  const duration = way === "in" ? 440 : 220;
  const move = dialog.animate(way === "in" ? [now ?? away, here] : [now ?? here, away], {
    id: ID,
    duration,
    easing: "cubic-bezier(0.3, 0.95, 0.2, 1)",
    fill: way === "out" ? "forwards" : "none",
  });
  // A tab out of sight doesn't finish its animations.
  return Promise.race([
    move.finished.then(
      () => undefined,
      () => undefined,
    ),
    new Promise<void>((done) => setTimeout(done, duration + 100)),
  ]);
}
