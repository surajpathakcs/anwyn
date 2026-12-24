// Changes the page's theme behind a circle that opens from an element, or closes on it. No React.
import { prefersReducedMotion } from "../internal/media";

let turn = 0;
/** The switch that was pressed. Only it stands in front: the page may have another, in a phone's menu. */
let pressed: HTMLElement | null = null;
/** Stops listening for a press on it while the pictures are in the way. */
let deafen: (() => void) | null = null;

/** The circle about the middle of a box that just covers a window. */
export function circleFrom(
  box: { left: number; top: number; width: number; height: number },
  width: number,
  height: number,
): { x: number; y: number; r: number } {
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  return { x, y, r: Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) };
}

/** Runs `change`, which has to have changed the page by the time it returns. Without browser support that's all. */
export function nightfall(from: HTMLElement, dark: boolean, change: () => void): void {
  if (!("startViewTransition" in document) || prefersReducedMotion()) {
    change();
    return;
  }
  const mine = ++turn;
  pressed?.removeAttribute("data-anwyn-turning");
  pressed = from;
  from.setAttribute("data-anwyn-turning", "");
  const root = document.documentElement;
  const { x, y, r } = circleFrom(from.getBoundingClientRect(), window.innerWidth, window.innerHeight);
  root.style.setProperty("--anwyn-night-at", `${x}px ${y}px`);
  root.style.setProperty("--anwyn-night-size", `${r}px`);
  root.setAttribute("data-anwyn-night", dark ? "falls" : "lifts");
  // The switch is a picture for now, so a press on it goes to the root, or in Firefox to what is behind it. Pass it on,
  // and keep it from whatever got it.
  // Starting the next transition makes the browser skip the one that's running.
  deafen?.();
  const passOn = (event: MouseEvent): void => {
    if (event.target instanceof Node && from.contains(event.target)) return;
    if (event.target !== root && event.detail === 0) return; // a key on something else, which has no place
    const box = from.getBoundingClientRect();
    const { clientX: atX, clientY: atY } = event;
    if (atX < box.left || atX > box.right || atY < box.top || atY > box.bottom) return;
    event.preventDefault();
    event.stopPropagation();
    from.click();
  };
  document.addEventListener("click", passOn, true);
  deafen = () => document.removeEventListener("click", passOn, true);
  const over = (): void => {
    if (mine !== turn) return; // pressed again meanwhile: the next one is using all this
    from.removeAttribute("data-anwyn-turning");
    pressed = null;
    deafen?.();
    root.removeAttribute("data-anwyn-night");
    root.style.removeProperty("--anwyn-night-at");
    root.style.removeProperty("--anwyn-night-size");
  };
  const transition = document.startViewTransition(change);
  transition.ready.catch(() => undefined); // skipped, because the tab is hidden or it was pressed again
  transition.finished.then(over, over);
}
