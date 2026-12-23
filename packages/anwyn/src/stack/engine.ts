// Measures the cards, brings a focused one back into sight, and where CSS has no scroll timelines, moves them.
import { observeInView } from "../internal/in-view";
import { subscribeScrollFrame } from "../internal/scroll";
import { covering, depthOf, tails } from "./pile";

export interface PileOptions {
  /** Names this instance's variables, so a stack inside a card keeps its own. */
  id: string;
  /** Nothing goes back: reduced motion. */
  still: boolean;
}

const hasTimelines = (): boolean =>
  typeof CSS !== "undefined" && CSS.supports("animation-timeline", "view()") && CSS.supports("timeline-scope", "--a");

const parts = (root: HTMLElement, name: string): HTMLElement[] =>
  [...root.children].filter((el): el is HTMLElement => el instanceof HTMLElement && el.classList.contains(name));

export function createPile(root: HTMLElement, { id, still }: PileOptions): () => void {
  const items = parts(root, "anwyn-stack-item");
  const marks = parts(root, "anwyn-stack-mark");
  const count = items.length;
  const stick = new Array<number>(count).fill(0);
  const from = new Array<number>(count).fill(0);
  const tops = new Array<number>(count).fill(0);
  const progress = new Array<number>(count).fill(0);
  const driver = still ? "still" : hasTimelines() ? "css" : "js";
  root.setAttribute("data-anwyn-state", driver);

  const read = (): void => {
    for (let i = 1; i < count; i++) tops[i] = marks[i].getBoundingClientRect().top;
  };
  const write = (): void => {
    for (let i = 1; i < count; i++) progress[i] = covering(tops[i], from[i], stick[i]);
    for (let i = 0; i < count; i++) items[i].style.setProperty("--anwyn-stack-back", depthOf(progress, i).toFixed(4));
  };

  const measure = (): void => {
    const heights = items.map((item) => item.offsetHeight);
    // The height comes first: a card taller than the window stops higher up, by its bottom.
    items.forEach((item, i) => item.style.setProperty("--anwyn-stack-h", `${heights[i]}px`));
    items.forEach((item, i) => (stick[i] = parseFloat(getComputedStyle(item).top) || 0));
    const room = tails(stick, heights);
    const windowHeight = document.documentElement.clientHeight || window.innerHeight;
    for (let i = 0; i < count; i++) {
      items[i].style.setProperty("--anwyn-stack-tail", `${room[i]}px`);
      if (i === 0) continue;
      marks[i].style.setProperty("--anwyn-stack-tail", `${room[i - 1]}px`);
      // A card starts to cover when it meets the lower edge of the one before.
      from[i] = Math.min(windowHeight, stick[i - 1] + heights[i - 1]);
      root.style.setProperty(`--anwyn-stack-from-${id}-${i}`, `${from[i]}px`);
      root.style.setProperty(`--anwyn-stack-at-${id}-${i}`, `${stick[i]}px`);
    }
    if (driver === "js") {
      read();
      write();
    }
  };

  const sizes = new ResizeObserver(measure);
  items.forEach((item) => sizes.observe(item));
  window.addEventListener("resize", measure);
  measure();

  let unsubscribe: (() => void) | null = null;
  const unwatch =
    driver === "js"
      ? observeInView(
          root,
          (inView) => {
            if (inView) unsubscribe ??= subscribeScrollFrame(read, write);
            else {
              unsubscribe?.();
              unsubscribe = null;
            }
          },
          { rootMargin: "100px" },
        )
      : null;

  // Tab can land in a card that others lie over. A press can't: it only reaches what is in sight.
  let pressed = false;
  let frame = 0;
  const press = (): void => {
    pressed = true;
  };
  const key = (): void => {
    pressed = false;
  };
  const focus = (event: FocusEvent): void => {
    if (pressed) return;
    const i = items.findIndex((item) => item.contains(event.target as Node));
    if (i < 0 || i === count - 1) return;
    cancelAnimationFrame(frame);
    // After the browser's own scroll to the focused thing, which doesn't know it is covered.
    frame = requestAnimationFrame(() => {
      const next = marks[i + 1];
      if (next.getBoundingClientRect().top >= from[i + 1] - 1) return;
      next.style.scrollMarginTop = `${from[i + 1]}px`;
      next.scrollIntoView({ block: "start", behavior: "instant" });
    });
  };
  root.addEventListener("pointerdown", press, true);
  document.addEventListener("keydown", key, true);
  root.addEventListener("focusin", focus);

  return () => {
    sizes.disconnect();
    window.removeEventListener("resize", measure);
    unwatch?.();
    unsubscribe?.();
    cancelAnimationFrame(frame);
    root.removeEventListener("pointerdown", press, true);
    document.removeEventListener("keydown", key, true);
    root.removeEventListener("focusin", focus);
    root.removeAttribute("data-anwyn-state");
    for (let i = 0; i < count; i++) {
      items[i].style.removeProperty("--anwyn-stack-back");
      items[i].style.removeProperty("--anwyn-stack-h");
      items[i].style.removeProperty("--anwyn-stack-tail");
      marks[i].style.removeProperty("--anwyn-stack-tail");
      root.style.removeProperty(`--anwyn-stack-from-${id}-${i}`);
      root.style.removeProperty(`--anwyn-stack-at-${id}-${i}`);
    }
  };
}
