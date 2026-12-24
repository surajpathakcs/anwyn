// Keeps a spread row inside the window, and opens it for a finger, which can't point.
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { spreadIn } from "./spread";

const MARGIN = 8;

export function useSpread(root: RefObject<HTMLDivElement | null>, gaps: number) {
  const [tapped, setTapped] = useState(false);
  const measured = useRef(false);

  /** Before it opens: the stylesheet's own step, or less where there's no room for it. */
  const measure = useCallback(() => {
    const el = root.current;
    if (!el || measured.current) return;
    measured.current = true;
    el.style.removeProperty("--anwyn-avatar-step");
    el.style.removeProperty("--anwyn-avatar-back");
    const style = getComputedStyle(el);
    const step = parseFloat(style.getPropertyValue("--anwyn-avatar-step"));
    if (!(step > 0)) return;
    const box = el.getBoundingClientRect();
    const sides = [box.left - MARGIN, document.documentElement.clientWidth - box.right - MARGIN];
    if (style.direction === "rtl") sides.reverse();
    const fit = spreadIn(gaps, step, sides[0], sides[1]);
    if (fit.step < step) el.style.setProperty("--anwyn-avatar-step", `${fit.step}px`);
    if (fit.back > 0) el.style.setProperty("--anwyn-avatar-back", `${fit.back}px`);
  }, [root, gaps]);
  /** The next time it opens it may be somewhere else. Not yet: it's still closing with these. */
  const forget = useCallback(() => {
    measured.current = false;
  }, []);

  useEffect(() => {
    if (!tapped) return;
    const onDown = (event: PointerEvent): void => {
      if (!root.current?.contains(event.target as Node)) setTapped(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [root, tapped]);

  return { tapped, tap: () => setTapped(true), measure, forget };
}
