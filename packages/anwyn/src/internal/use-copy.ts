// Copies, and says for a moment that it did.
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

export type CopyState = "idle" | "copied" | "refused";
const SHOWN = 1600;

/** Selects what `el` holds, for the visitor to copy by hand. */
function select(el: HTMLElement | null): void {
  if (el) window.getSelection()?.selectAllChildren(el);
}

export function useCopy(text: string, code: RefObject<HTMLElement | null>): [CopyState, () => void] {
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
    const refuse = (): void => {
      select(code.current);
      show("refused");
    };
    // Missing on a page that isn't served over https.
    const clipboard = navigator.clipboard as Clipboard | undefined;
    if (clipboard) clipboard.writeText(text).then(() => show("copied"), refuse);
    else refuse();
  }, [text, code]);

  return [state, copy];
}
