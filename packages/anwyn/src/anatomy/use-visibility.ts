// Whether the drawing should show: hover, keyboard focus and touch, and whether the element is on screen.
import { useEffect, useState } from "react";
import { observeInView } from "../internal/in-view";
import { useLatest } from "../internal/ref";

const HIDE_MS = 150; // pointer grace after leaving
const LINGER_MS = 2000; // a touch keeps it shown this long after lifting

const focusVisible = (node: EventTarget | null): boolean => {
  try {
    return node instanceof Element && node.matches(":focus-visible");
  } catch {
    return true; // a browser without :focus-visible: any focus counts
  }
};

export interface Visibility {
  /** Asked for, on screen and with an element to measure. */
  visible: boolean;
  inView: boolean;
}

export function useVisibility(
  target: Element | null,
  mode: "hover" | "always",
  open: boolean | undefined,
  onOpenChange: ((open: boolean) => void) | undefined,
): Visibility {
  const [hovered, setHovered] = useState(false);
  const [inView, setInView] = useState(false);
  const openRef = useLatest(open);
  const onOpenChangeRef = useLatest(onOpenChange);

  const wantShown = open ?? (mode === "always" || hovered);
  const visible = wantShown && inView && target !== null;

  // Hover and focus (hover mode only). No handler ever stops an event or prevents its default.
  useEffect(() => {
    if (!target || mode !== "hover") return;
    let pointerIn = false;
    let focusIn = false;
    let last = false;
    let timer = 0;
    const apply = (): void => {
      const next = pointerIn || focusIn;
      if (next === last) return;
      last = next;
      if (openRef.current === undefined) setHovered(next); // uncontrolled
      onOpenChangeRef.current?.(next); // both
    };
    const later = (ms: number, fn: () => void): void => {
      clearTimeout(timer);
      timer = window.setTimeout(fn, ms);
    };
    const enter = (): void => {
      clearTimeout(timer);
      pointerIn = true;
      apply();
    };
    const leaveLater = (ms: number): void =>
      later(ms, () => {
        pointerIn = false;
        apply();
      });
    const touch = (event: Event): boolean => "pointerType" in event && event.pointerType === "touch";
    const ac = new window.AbortController();
    const opts = { signal: ac.signal };
    target.addEventListener("pointerenter", (e) => !touch(e) && enter(), opts);
    target.addEventListener("pointerleave", (e) => !touch(e) && leaveLater(HIDE_MS), opts);
    target.addEventListener("pointerdown", (e) => touch(e) && enter(), opts);
    target.addEventListener("pointerup", (e) => touch(e) && leaveLater(LINGER_MS), opts);
    target.addEventListener("pointercancel", (e) => touch(e) && leaveLater(LINGER_MS), opts);
    target.addEventListener(
      "focusin",
      (e) => {
        if (!focusVisible(e.target)) return;
        focusIn = true;
        apply();
      },
      opts,
    );
    target.addEventListener(
      "focusout",
      (e) => {
        const next = e instanceof FocusEvent ? e.relatedTarget : null;
        if (next instanceof Node && target.contains(next)) return;
        focusIn = false;
        apply();
      },
      opts,
    );
    return () => {
      ac.abort();
      clearTimeout(timer);
      if (last) setHovered(false); // harmless when controlled: `open` decides then
    };
  }, [target, mode, openRef, onOpenChangeRef]);

  // In view: nothing observes a hidden element.
  useEffect(() => {
    if (!target || !wantShown) return;
    const stop = observeInView(target, setInView, { rootMargin: "100px" });
    return () => {
      stop();
      setInView(false);
    };
  }, [target, wantShown]);

  return { visible, inView };
}
