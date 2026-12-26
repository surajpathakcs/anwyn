import { useEffect, useState, type RefObject } from "react";

/** Whether there's more sideways than fits. `what` is what's in it, so that it looks again when that grows. */
export function useScrolls(ref: RefObject<HTMLElement | null>, what: unknown): boolean {
  const [scrolls, setScrolls] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const watch = new ResizeObserver(() => setScrolls(el.scrollWidth - el.clientWidth > 1));
    watch.observe(el);
    return () => watch.disconnect();
  }, [ref, what]);
  return scrolls;
}
