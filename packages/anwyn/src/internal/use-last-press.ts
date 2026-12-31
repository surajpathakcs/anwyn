// Remembers what was last pressed, so a dialog knows which button opened it.
import { useCallback, useEffect, useRef } from "react";

/** A press longer ago than this didn't open the dialog (ms). */
const RECENT = 1000;

/** Not the focused element: Safari doesn't focus a button that's clicked. A key press on a button clicks it too. */
export function useLastPress(): () => HTMLElement | null {
  const last = useRef<{ el: HTMLElement; at: number } | null>(null);
  useEffect(() => {
    const onClick = (event: MouseEvent): void => {
      const el = event.target instanceof Element ? event.target.closest<HTMLElement>("button, a, [role]") : null;
      last.current = el && { el, at: performance.now() };
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);
  return useCallback(() => (last.current && performance.now() - last.current.at < RECENT ? last.current.el : null), []);
}

/**
 * Call it before showModal(). The browser gives the focus back to whatever had it, and after a click in Safari that's
 * nothing: a closed dialog would leave people who use keys or VoiceOver at the top of the page.
 */
export function focusPressed(pressed: HTMLElement | null): void {
  const now = document.activeElement;
  if (pressed && now !== pressed && now?.contains(pressed)) pressed.focus({ preventScroll: true });
}
