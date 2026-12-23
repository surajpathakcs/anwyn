import { useEffect, useRef, type RefObject } from "react";
import { prefersReducedMotion } from "../internal/media";

/** One small shake of the head when an error appears or changes. One that was there from the start stays still. */
export function useNudge(ref: RefObject<HTMLElement | null>, error: string | null | undefined): void {
  const last = useRef(error);
  useEffect(() => {
    if (error === last.current) return;
    last.current = error;
    if (!error || prefersReducedMotion()) return;
    ref.current?.animate({ translate: ["0", "-3px", "2px", "-1px", "0"] }, { duration: 320, easing: "ease-out" });
  }, [ref, error]);
}
