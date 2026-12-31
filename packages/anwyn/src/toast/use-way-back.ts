// Where the keyboard goes when the message it's on leaves: to the next one, or back to where it came from.
import { useCallback, useEffect, useRef, type RefObject } from "react";

/** `any` is whether there are messages. Returns what a message calls as it leaves. */
export function useWayBack(root: RefObject<HTMLElement | null>, any: boolean): (message: HTMLElement) => void {
  const from = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!any) return;
    const onFocus = ({ target, relatedTarget }: FocusEvent): void => {
      const el = root.current;
      if (!(target instanceof Node) || !el?.contains(target)) return;
      if (relatedTarget instanceof HTMLElement && !el.contains(relatedTarget)) from.current = relatedTarget;
    };
    document.addEventListener("focusin", onFocus);
    return () => {
      document.removeEventListener("focusin", onFocus);
      from.current = null;
    };
  }, [root, any]);

  return useCallback(
    (message) => {
      // A finger or a mouse hasn't lost its place, and a field given the focus would bring up a phone's keyboard.
      if (!message.querySelector(":focus-visible")) return;
      const next = root.current?.querySelector<HTMLElement>(".anwyn-toast:not([data-leaving]) .anwyn-toast-close");
      (next ?? from.current)?.focus({ preventScroll: true });
    },
    [root],
  );
}
