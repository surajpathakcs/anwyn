import { useEffect, useState, type RefObject } from "react";

const STOPS = 'a[href], button, input, select, textarea, iframe, summary, [contenteditable], [tabindex="0"]';

/**
 * Whether there's more in it than fits, and nothing to stop at on the way. Then it's a stop itself: Safari doesn't make
 * one of what scrolls, as the others do, and the arrow keys would never reach the rest.
 */
export function useScrolls(ref: RefObject<HTMLElement | null>): boolean {
  const [scrolls, setScrolls] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const watch = new ResizeObserver(() => {
      const more = el.scrollHeight - el.clientHeight > 1 || el.scrollWidth - el.clientWidth > 1;
      setScrolls(more && !/hidden|clip|visible/.test(getComputedStyle(el).overflowY) && !el.querySelector(STOPS));
    });
    watch.observe(el);
    if (el.firstElementChild) watch.observe(el.firstElementChild);
    return () => watch.disconnect();
  }, [ref]);
  return scrolls;
}
