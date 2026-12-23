// Moves between pictures of the two pages, taken by the browser (the View Transitions API). No React.
import { bendIn } from "./bend";
import type { PageTransitionKind } from "./types";

/** The page stands still while it waits for the next one, so it doesn't wait long. */
const PATIENCE = 1500;

export const canSnapshot = (): boolean => "startViewTransition" in document;

let latest: ViewTransition | null = null;

/** Goes to the next page and animates the two pictures. `arrived` settles when the new page is on screen. */
export function snapshot(kind: PageTransitionKind, link: Element, go: () => void, arrived: Promise<void>): void {
  const root = document.documentElement;
  const box = link.getBoundingClientRect();
  root.dataset.anwynPage = kind;
  // Where "open" opens from: the link, as distances from the four edges.
  const from = [box.top, innerWidth - box.right, innerHeight - box.bottom, box.left];
  root.style.setProperty("--anwyn-page-from", from.map((n) => `${Math.max(0, Math.round(n))}px`).join(" "));

  const transition = document.startViewTransition(async () => {
    go();
    const late = new Promise<true>((resolve) => setTimeout(resolve, PATIENCE, true));
    if (await Promise.race([arrived, late])) transition.skipTransition();
  });
  latest = transition;
  transition.ready.then(
    () => {
      if (kind === "bend") bendIn(document);
    },
    () => undefined, // skipped, by a newer visit or by us
  );
  void transition.finished.finally(() => {
    if (latest !== transition) return;
    delete root.dataset.anwynPage;
    root.style.removeProperty("--anwyn-page-from");
  });
}
