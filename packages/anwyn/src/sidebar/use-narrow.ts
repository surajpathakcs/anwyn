// Whether there's room for a column: under 48em of window, or of the frame it's contained in.
import { useState, type RefObject } from "react";
import { useMediaQuery } from "../internal/media";
import { useIsoLayoutEffect } from "../internal/ref";

/** The nearest container, as the stylesheet's own query finds it. */
function frameOf(el: HTMLElement): HTMLElement | null {
  for (let at = el.parentElement; at; at = at.parentElement) {
    if ((getComputedStyle(at).containerType || "normal") !== "normal") return at;
  }
  return el.parentElement;
}

export function useNarrow(root: RefObject<HTMLElement | null>, contained: boolean): boolean {
  const small = useMediaQuery("(width < 48em)");
  const [tight, setTight] = useState(false);

  useIsoLayoutEffect(() => {
    const frame = contained && root.current ? frameOf(root.current) : null;
    if (!frame) return;
    const look = (): void => {
      const width = frame.clientWidth;
      const em = parseFloat(getComputedStyle(frame).fontSize) || 16;
      if (width > 0) setTight(width < 48 * em);
    };
    look();
    const watch = new ResizeObserver(look);
    watch.observe(frame);
    return () => watch.disconnect();
  }, [root, contained]);

  return contained ? tight : small;
}
