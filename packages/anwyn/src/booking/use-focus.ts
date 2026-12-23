// Moves the focus, once the step it belongs to is on the page.
import { useCallback, useRef, type RefObject } from "react";
import { useIsoLayoutEffect } from "../internal/ref";

export function useFocus(): { root: RefObject<HTMLDivElement | null>; focusOn: (selector: string) => void } {
  const root = useRef<HTMLDivElement>(null);
  const wants = useRef("");
  useIsoLayoutEffect(() => {
    const selector = wants.current;
    if (!selector) return;
    wants.current = "";
    root.current?.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });
  });
  const focusOn = useCallback((selector: string) => {
    wants.current = selector;
  }, []);
  return { root, focusOn };
}
