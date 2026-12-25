// Copies, and says for a moment that it did.
import { useCallback, useEffect, useRef, useState } from "react";

export type CopyState = "idle" | "copied" | "refused";
const SHOWN = 1800;

export function useCopy(text: string): [CopyState, () => void] {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef(0);
  const alive = useRef(false);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clearTimeout(timer.current);
    };
  }, []);
  const copy = useCallback(() => {
    const show = (next: CopyState): void => {
      if (!alive.current) return;
      setState(next);
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setState("idle"), SHOWN);
    };
    // Missing on a page that isn't served over https.
    const clipboard = navigator.clipboard as Clipboard | undefined;
    if (clipboard)
      clipboard.writeText(text).then(
        () => show("copied"),
        () => show("refused"),
      );
    else show("refused");
  }, [text]);
  return [state, copy];
}
