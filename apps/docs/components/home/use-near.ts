import { useEffect, useState, type RefObject } from "react";

/** Turns true, for good, once this is nearly on the screen. What costs something to load waits for it. */
export function useNear(box: RefObject<Element | null>, margin = "400px"): boolean {
  const [isNear, setIsNear] = useState(false);
  useEffect(() => {
    if (!box.current || isNear) return;
    const watch = new IntersectionObserver(([entry]) => entry.isIntersecting && setIsNear(true), {
      rootMargin: margin,
    });
    watch.observe(box.current);
    return () => watch.disconnect();
  }, [box, margin, isNear]);
  return isNear;
}
