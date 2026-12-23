import { useEffect, useState, type RefObject } from "react";

/** Whether there's more sideways than fits. Only then does it need a place in the Tab order. */
export function useScrolls(ref: RefObject<HTMLElement | null>): boolean {
  const [scrolls, setScrolls] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const watch = new ResizeObserver(() => setScrolls(el.scrollWidth - el.clientWidth > 1));
    watch.observe(el);
    if (el.firstElementChild) watch.observe(el.firstElementChild);
    return () => watch.disconnect();
  }, [ref]);
  return scrolls;
}
