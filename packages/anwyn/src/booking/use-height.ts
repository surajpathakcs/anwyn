import { useEffect, type RefObject } from "react";

/**
 * Gives `outer` the height of `inner` in pixels, so CSS can ease from one to the next. While a week is folding the
 * height already changes by itself, and is followed without easing.
 */
export function useHeight(outer: RefObject<HTMLElement | null>, inner: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const box = outer.current;
    const content = inner.current;
    if (!box || !content || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      const height = content.offsetHeight;
      if (!height) return;
      const folding =
        "getAnimations" in content &&
        content
          .getAnimations({ subtree: true })
          .some((a) => a.playState === "running" && (a as CSSTransition).transitionProperty === "grid-template-rows");
      box.style.transition = folding ? "none" : "";
      box.style.height = `${height}px`;
    });
    observer.observe(content);
    return () => {
      observer.disconnect();
      box.style.height = "";
      box.style.transition = "";
    };
  }, [outer, inner]);
}
