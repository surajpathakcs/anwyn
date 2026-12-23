// Lets the toolbar grow and shrink smoothly around its contents.
import { useRef, type RefObject } from "react";
import { prefersReducedMotion } from "../internal/media";
import { useIsoLayoutEffect } from "../internal/ref";

/** The toolbar is centred, so when it grows by d, everything on its left moves d/2 one way and the rest the other. */
function stretch(tray: HTMLElement, by: number): void {
  const half = by / 2;
  const start = getComputedStyle(tray).direction === "rtl" ? -half : half;
  const options: KeyframeAnimationOptions = {
    duration: 320,
    easing: "cubic-bezier(0.2, 0.9, 0.2, 1)",
    composite: "add",
  };
  for (const part of tray.children) {
    const side = part.getAttribute("data-side");
    if (side === "both") part.animate({ left: [`${half}px`, "0px"], right: [`${half}px`, "0px"] }, options);
    else if (side) part.animate({ translate: [`${side === "start" ? start : -start}px 0px`, "0px 0px"] }, options);
  }
}

/** Runs when `contents` changes: the words that decide the width. */
export function useWidth(ref: RefObject<HTMLElement | null>, contents: string): void {
  const last = useRef(0);

  useIsoLayoutEffect(() => {
    const tray = ref.current;
    if (!tray) return;
    const width = tray.offsetWidth;
    const by = width - last.current;
    if (last.current && by && !prefersReducedMotion()) stretch(tray, by);
    last.current = width;
    const watch = new ResizeObserver(() => {
      last.current = tray.offsetWidth;
    });
    watch.observe(tray);
    return () => watch.disconnect();
  }, [ref, contents]);
}
