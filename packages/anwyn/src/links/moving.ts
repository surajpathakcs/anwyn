// What may move a node without telling anyone.
import { observeInView } from "../internal/in-view";

/** Ms between two looks: nothing tells of an `el.animate()`, or of a rule elsewhere on the page. */
const GLANCE = 250;

/** How large a pixel of its own is on the screen: not 1 in something that is scaled. */
export const scaleOf = (el: HTMLElement): number => el.getBoundingClientRect().width / el.offsetWidth || 1;

/** Whether something runs in `root` that may move a node, though it may be resting now. */
export function animates(root: HTMLElement): boolean {
  if (!("getAnimations" in root)) return false;
  return root.getAnimations({ subtree: true }).some(({ playState, timeline, effect }) => {
    // One that goes by the scroll is heard with the scroll.
    if (playState !== "running" || timeline !== document.timeline) return false;
    // Inside a node it can only change the node's size, and that is heard too.
    const el = (effect as KeyframeEffect | null)?.target;
    return !el?.parentElement?.closest(".anwyn-links-node");
  });
}

/** Calls `look` a few times a second while `root` can be seen. */
export function glance(root: HTMLElement, look: () => void): () => void {
  let timer = 0;
  const unsee = observeInView(root, (inView) => {
    clearInterval(timer);
    if (!inView) return;
    timer = window.setInterval(() => {
      if (!document.hidden) look();
    }, GLANCE);
  });
  return () => {
    unsee();
    clearInterval(timer);
  };
}
