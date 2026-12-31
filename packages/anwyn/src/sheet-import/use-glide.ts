// Lets the import change size smoothly when what's in it is swapped.
import { useEffect, useRef, type RefObject } from "react";
import { prefersReducedMotion } from "../internal/media";
import { useIsoLayoutEffect } from "../internal/ref";

/** Gathers speed, so the way is seen, and lands softly. */
const GLIDE = { duration: 440, easing: "cubic-bezier(0.4, 0, 0.1, 1)" };

/** `page` names what's being shown. The last thing in the box is the `problem`. */
export function useGlide(box: RefObject<HTMLElement | null>, page: string, problem: string | null): void {
  /** As last drawn, which may be halfway. */
  const height = useRef(0);
  const shown = useRef(page);
  const glide = useRef<Animation | null>(null);

  useIsoLayoutEffect(() => {
    const el = box.current;
    const isNew = shown.current !== page;
    shown.current = page;
    glide.current?.cancel();
    glide.current = null;
    const from = height.current;
    if (!el || from === 0 || prefersReducedMotion()) return;
    const to = el.offsetHeight;
    // Only down is it cut, or the rings around what has the focus would be.
    const cut = { overflowY: "clip" };
    if (from !== to)
      glide.current = el.animate(
        [
          { ...cut, height: `${from}px` },
          { ...cut, height: `${to}px` },
        ],
        GLIDE,
      );
    // The bar that says how far along it is stays.
    const news = isNew
      ? [...el.children].filter((part) => !part.matches(".anwyn-sheet-import-way"))
      : [el.lastElementChild];
    for (const part of news) part?.animate({ opacity: [0, 1] }, { duration: 240, easing: "ease" });
  }, [box, page, problem]);

  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(() => {
      height.current = el.offsetHeight;
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [box]);
}
