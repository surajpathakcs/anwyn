import { useEffect, useRef } from "react";
import { useLatest } from "../internal/ref";

/** What a press is meant for. */
const PRESSED = "a, button, input, label, select, summary, textarea, [role]";

/**
 * Runs `then` at once, or after the press that is going on. A button being pressed takes the focus first: if anything
 * above it changed height now, it would move from under the pointer, and never hear the click.
 */
export function useAfterPress(then: () => void): () => void {
  const now = useLatest(then);
  const isPressing = useRef(false);
  const isWaiting = useRef(false);

  useEffect(() => {
    const onDown = (event: MouseEvent): void => {
      isPressing.current = event.target instanceof Element && event.target.closest(PRESSED) !== null;
    };
    const onUp = (): void => {
      isPressing.current = false;
      if (isWaiting.current) now.current();
      isWaiting.current = false;
    };
    // By mouseup it's settled what is clicked.
    document.addEventListener("mousedown", onDown, true);
    document.addEventListener("mouseup", onUp, true);
    document.addEventListener("dragend", onUp, true);
    return () => {
      document.removeEventListener("mousedown", onDown, true);
      document.removeEventListener("mouseup", onUp, true);
      document.removeEventListener("dragend", onUp, true);
    };
  }, [now]);

  // This render's own `then`: while the page is being changed, the latest isn't written down yet.
  return () => {
    if (isPressing.current) isWaiting.current = true;
    else then();
  };
}
