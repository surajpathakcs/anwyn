// Whether it's too narrow for a week. Null until it has been measured.
import { useEffect, useState, type RefObject } from "react";

/** The same as the container query in the stylesheet. */
const NARROW = 30;

export function useNarrow(ref: RefObject<HTMLElement | null>, asked: boolean): boolean | null {
  const [narrow, setNarrow] = useState<boolean | null>(null);
  useEffect(() => {
    if (!ref.current || !asked) return;
    const watch = new ResizeObserver(([{ contentRect }]) => {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      // Hidden, it has no width to go by.
      if (contentRect.width > 0) setNarrow(contentRect.width < NARROW * rem);
    });
    watch.observe(ref.current);
    return () => watch.disconnect();
  }, [ref, asked]);
  return narrow;
}
