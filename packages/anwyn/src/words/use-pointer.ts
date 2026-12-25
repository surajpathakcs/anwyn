// The mouse on the word holds it still, and so do a tap and the focus; or, with when="hover", they move it on.
import { useEffect, type RefObject } from "react";

/** What the word may be a part of, and is pressed with it. */
export const CONTROL = "a, button, [role=button], label, summary";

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
  tap: RefObject<() => void>,
  step: RefObject<() => void>,
): void {
  useEffect(() => {
    const el = root.current;
    if (!el || still) return;
    const control = el.closest<HTMLElement>(CONTROL);
    const heard = new AbortController();
    const { signal } = heard;
    if (does === "step") {
      const next = (): void => step.current();
      (control ?? el).addEventListener("pointerenter", next, { signal });
      (control ?? el).addEventListener("focusin", next, { signal });
      return () => heard.abort();
    }
    let over = false;
    let focus = false;
    let finger = false;
    const tell = (): void => onHold(over || focus);
    const on = (name: string, hear: (event: Event) => void, from: HTMLElement = el): void =>
      from.addEventListener(name, hear, { signal });
    on("pointerenter", (event) => {
      // A finger that has been and gone holds nothing.
      over = (event as PointerEvent).pointerType === "mouse";
      tell();
    });
    on("pointerleave", () => {
      over = false;
      tell();
    });
    if (control) {
      // Here a tap already means something, and the focus rests on what's around the word.
      const rest = (now: boolean) => (): void => {
        focus = now && control.matches(":focus-visible");
        tell();
      };
      on("focusin", rest(true), control);
      on("focusout", rest(false), control);
    } else {
      on("pointerdown", (event) => (finger = (event as PointerEvent).pointerType !== "mouse"));
      on("click", (event) => {
        // The button inside it answers for itself.
        if (finger && !(event.target as Element).closest("button")) tap.current();
        finger = false;
      });
    }
    return () => {
      heard.abort();
      onHold(false);
    };
  }, [root, does, still, onHold, tap, step]);
}
