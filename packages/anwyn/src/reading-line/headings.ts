// Finds the article in the page and reads its headings, again whenever its content changes.
import { addHeading, flatten, freeId, type Section } from "./outline";
import type { ReadingLineProps } from "./types";

function find(target: ReadingLineProps["target"]): HTMLElement | null {
  if (!target) return document.querySelector("article");
  if (typeof target === "string") return document.querySelector<HTMLElement>(target);
  return target.current;
}

/**
 * Finds the article and reads its sections, giving any heading without an id one. Scans again
 * (debounced) when the article's content changes. Returns the function that stops it.
 */
export function watchHeadings(
  target: ReadingLineProps["target"],
  onArticle: (article: HTMLElement | null) => void,
  onSections: (sections: Section[]) => void,
) {
  let timer = 0;
  let observer: MutationObserver | undefined;
  let key = "";
  const scan = (el: HTMLElement) => {
    const taken = new Set<string>();
    const found: Section[] = [];
    el.querySelectorAll("h2, h3").forEach((h, at) => {
      const text = h.textContent.trim();
      if (!h.id) h.id = freeId(text, (id) => taken.has(id) || document.getElementById(id));
      taken.add(h.id);
      addHeading(found, { at, id: h.id, text }, h.tagName === "H3");
    });
    const next = flatten(found)
      .map((h) => `${h.id}|${h.text}`)
      .join("\n");
    if (next !== key) {
      key = next;
      onSections(found);
    }
  };
  const frame = requestAnimationFrame(() => {
    const el = find(target);
    onArticle(el);
    if (!el) return;
    scan(el);
    observer = new MutationObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        scan(el);
      }, 200);
    });
    observer.observe(el, { childList: true, subtree: true, characterData: true });
  });
  return () => {
    cancelAnimationFrame(frame);
    window.clearTimeout(timer);
    observer?.disconnect();
  };
}
