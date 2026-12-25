// The pointer on the word holds it still, or, with when="hover", moves it on.
import { useEffect, type RefObject } from "react";

/** Somebody is copying from it. */
export const selecting = (root: HTMLElement | null): boolean => {
  const chosen = root && window.getSelection();
  return Boolean(chosen && !chosen.isCollapsed && chosen.containsNode(root, true));
};

export function usePointer(
  root: RefObject<HTMLElement | null>,
  does: "hold" | "step",
  still: boolean,
  onHold: (held: boolean) => void,
  step: RefObject<() => void>,
): void {
  useEffect(() => {
    const el = root.current;
    if (!el || still) return;
    if (does === "step") {
      const from = el.closest<HTMLElement>("a, button, [role=button], label, summary") ?? el;
      const next = (): void => step.current();
      from.addEventListener("pointerenter", next);
      from.addEventListener("focusin", next);
      return () => {
        from.removeEventListener("pointerenter", next);
        from.removeEventListener("focusin", next);
      };
    }
    // A finger that has been and gone holds nothing.
    const enter = (event: PointerEvent): void => onHold(event.pointerType === "mouse");
    const leave = (): void => onHold(false);
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
      onHold(false);
    };
  }, [root, does, still, onHold, step]);
}
