import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

/** Sets the field to the height of its text. The stylesheet glides there and caps it. */
export function useGrow(value: string): RefObject<HTMLTextAreaElement | null> {
  const ref = useRef<HTMLTextAreaElement>(null);
  const fit = (el: HTMLTextAreaElement): void => {
    // Start from where it is now, so a change half way through turns smoothly.
    const from = el.offsetHeight;
    el.style.transition = "none";
    el.style.height = "auto";
    const full = el.scrollHeight;
    el.style.height = `${String(from)}px`;
    el.getBoundingClientRect(); // so that it's a start to glide from
    el.style.transition = "";
    if (full > 0) el.style.height = `${String(full)}px`;
    else el.style.height = "";
  };

  useLayoutEffect(() => {
    if (ref.current) fit(ref.current);
  }, [value]);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    let width = el.offsetWidth;
    const watch = new ResizeObserver(() => {
      if (el.offsetWidth === width) return;
      width = el.offsetWidth;
      fit(el);
    });
    watch.observe(el);
    return () => {
      watch.disconnect();
    };
  }, []);

  return ref;
}
