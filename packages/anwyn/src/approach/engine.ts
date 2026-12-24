// Keeps the words out of reach until they're to be seen, and where CSS has no scroll timelines, writes the progress.
import { observeInView } from "../internal/in-view";
import { subscribeScrollFrame } from "../internal/scroll";
import { progressAt, SHOWN } from "./progress";

const hasTimelines = (): boolean => typeof CSS !== "undefined" && CSS.supports("animation-timeline", "view()");

export function createApproach(root: HTMLElement, words: HTMLElement): () => void {
  const driver = hasTimelines() ? "css" : "js";
  root.setAttribute("data-anwyn-state", driver);
  let p = 0;

  const read = (): void => {
    // The words lie exactly the whole distance below the section's top.
    p = progressAt(root.getBoundingClientRect().top, words.offsetTop);
  };
  const write = (): void => {
    if (driver === "js") root.style.setProperty("--anwyn-approach-p", p.toFixed(4));
    const away = p < SHOWN;
    if (away === words.hasAttribute("inert")) return;
    // Focus must not be lost inside something that goes out of reach.
    if (away && words.contains(document.activeElement)) {
      root.tabIndex = -1;
      root.focus({ preventScroll: true });
    }
    words.toggleAttribute("inert", away);
  };
  const update = (): void => {
    read();
    write();
  };

  let unsubscribe: (() => void) | null = null;
  const stop = (): void => {
    unsubscribe?.();
    unsubscribe = null;
  };
  update();
  const unwatch = observeInView(
    root,
    (inView) => {
      if (inView) unsubscribe ??= subscribeScrollFrame(read, write);
      else {
        stop();
        update();
      }
    },
    { rootMargin: "100px" },
  );

  return () => {
    unwatch();
    stop();
    words.removeAttribute("inert");
    root.style.removeProperty("--anwyn-approach-p");
    root.removeAttribute("data-anwyn-state");
  };
}
