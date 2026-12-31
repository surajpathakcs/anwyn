// What can be seen of the page while a phone's keyboard lies over it. No React.
import type { Box } from "./place";

/** The part of the window that isn't covered: all of it, or what's above the keyboard. */
export function seen(): Box {
  const page = document.documentElement;
  const view = window.visualViewport;
  const width = page.clientWidth || window.innerWidth;
  const height = page.clientHeight || window.innerHeight;
  // Zoomed in by hand, the page is still laid out in the whole window.
  if (!view || view.scale > 1.01) return { left: 0, top: 0, width, height };
  return { left: 0, top: view.offsetTop, width, height: Math.min(height, view.height) };
}

/** Calls `lay` whenever the keyboard comes, goes or moves the page. Returns a way to stop. */
export function watchSeen(lay: () => void): () => void {
  const view = window.visualViewport;
  view?.addEventListener("resize", lay);
  view?.addEventListener("scroll", lay);
  return () => {
    view?.removeEventListener("resize", lay);
    view?.removeEventListener("scroll", lay);
  };
}

/** Keeps the height of what's covered at the bottom of the window in a style variable. Returns a way to stop. */
export function tellCovered(el: HTMLElement, name: `--anwyn-${string}`): () => void {
  const lay = (): void => {
    const view = window.visualViewport;
    const covered = !view || view.scale > 1.01 ? 0 : Math.max(0, window.innerHeight - view.height - view.offsetTop);
    el.style.setProperty(name, `${covered}px`);
  };
  lay();
  return watchSeen(lay);
}
