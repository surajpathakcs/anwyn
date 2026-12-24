// Finds a step's thing and brings it into sight. No React.
import type { TourStep } from "./types";

/** How long a thing may take to appear (ms), and how often it's looked for. */
const WAIT = 1000;
const EVERY = 50;

function look(target: NonNullable<TourStep["target"]>): Element | null {
  let el: Element | null;
  try {
    el = typeof target === "string" ? document.querySelector(target) : target.current;
  } catch {
    return null; // not a selector
  }
  // One that isn't drawn isn't there. jsdom can't tell.
  if (!el?.isConnected || ("checkVisibility" in el && !el.checkVisibility())) return null;
  return el;
}

/** The thing, waiting a second for it. Null if it never came, or the signal ends the wait. */
export function findTarget(target: NonNullable<TourStep["target"]>, signal: AbortSignal): Promise<Element | null> {
  return new Promise((resolve) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const end = (found: Element | null): void => {
      clearTimeout(timer);
      signal.removeEventListener("abort", stop);
      resolve(found);
    };
    const stop = (): void => end(null);
    const attempt = (left: number): void => {
      const el = look(target);
      if (el || left <= 0) end(el);
      else timer = setTimeout(() => attempt(left - EVERY), EVERY);
    };
    signal.addEventListener("abort", stop);
    attempt(WAIT);
  });
}

/** True if any of it is cut off, by the window or by a scroller it's in. */
function outOfSight(el: Element): boolean {
  const box = el.getBoundingClientRect();
  if (box.top < 0 || box.left < 0 || box.bottom > window.innerHeight || box.right > window.innerWidth) return true;
  for (let at = el.parentElement; at && at !== document.body; at = at.parentElement) {
    if (at === document.documentElement || getComputedStyle(at).overflow === "visible") continue;
    const view = at.getBoundingClientRect();
    if (box.top < view.top || box.left < view.left || box.bottom > view.bottom || box.right > view.right) return true;
  }
  return false;
}

export function bringIntoSight(el: Element, still: boolean): void {
  if (!outOfSight(el) || !("scrollIntoView" in el)) return;
  const tall = el.getBoundingClientRect().height > window.innerHeight;
  el.scrollIntoView({ block: tall ? "start" : "center", inline: "nearest", behavior: still ? "auto" : "smooth" });
}
