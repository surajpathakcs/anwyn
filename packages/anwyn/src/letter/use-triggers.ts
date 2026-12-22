// What asks the letter to open or fold: the page scrolling, and focus moving into it.
import { useEffect, type RefObject } from "react";
import { observeInView } from "../internal/in-view";
import { useLatest } from "../internal/ref";
import { subscribeScrollFrame } from "../internal/scroll";
import { PACKET_CENTRE, trigger } from "./fold";

export interface TriggerOptions {
  rootRef: RefObject<HTMLDivElement | null>;
  snapRef: RefObject<boolean>;
  still: boolean;
  wantOpen: boolean;
  refold: boolean;
  request: (open: boolean) => void;
}

export function useTriggers({ rootRef, snapRef, still, wantOpen, refold, request }: TriggerOptions): void {
  const wantRef = useLatest(wantOpen);
  const refoldRef = useLatest(refold);
  const requestRef = useLatest(request);

  // Triggers: scrolling into place opens it, scrolling back away folds it, focus moving in opens it.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || still) return;
    let unsubscribe: (() => void) | null = null;
    let first = true;
    const check = (): void => {
      const rect = root.getBoundingClientRect();
      const want = wantRef.current;
      const next = trigger(rect.top, rect.height, window.innerHeight, want, refoldRef.current);
      const wasFirst = first;
      first = false;
      if (next === null || next === want) return;
      // Reloaded below the letter: it is already open, so open it without the show.
      if (wasFirst && next && rect.top + rect.height * PACKET_CENTRE < 0) snapRef.current = true;
      requestRef.current(next);
    };
    const stopView = observeInView(
      root,
      (inView) => {
        if (inView && !unsubscribe) unsubscribe = subscribeScrollFrame(check);
        else if (!inView && unsubscribe) {
          unsubscribe();
          unsubscribe = null;
        }
      },
      { rootMargin: "50% 0px" },
    );
    const onFocusIn = (): void => {
      if (!wantRef.current) requestRef.current(true);
    };
    root.addEventListener("focusin", onFocusIn);
    return () => {
      stopView();
      unsubscribe?.();
      root.removeEventListener("focusin", onFocusIn);
    };
  }, [still, rootRef, snapRef, wantRef, refoldRef, requestRef]);
}
