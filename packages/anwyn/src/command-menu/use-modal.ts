// Shows a dialog above the page while it's mounted, and tells when it has finished leaving.
import { useEffect, type RefObject } from "react";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { lockScroll } from "../internal/scroll-lock";
import { tellCovered } from "../internal/seen";
import { whenStill } from "../internal/still";
import { focusPressed } from "../internal/use-last-press";

interface Modal {
  open: boolean;
  lastPress: () => HTMLElement | null;
  onGone: () => void;
}

export function useModal(dialog: RefObject<HTMLDialogElement | null>, { open, lastPress, onGone }: Modal): void {
  const gone = useLatest(onGone);

  useIsoLayoutEffect(() => {
    const el = dialog.current;
    if (!el) return;
    focusPressed(lastPress());
    const unlock = lockScroll();
    el.showModal();
    const unwatch = tellCovered(el, "--anwyn-command-covered");
    return () => {
      unwatch();
      unlock();
      el.close();
    };
  }, [dialog, lastPress]);

  useEffect(() => {
    if (open || !dialog.current) return;
    let current = true;
    void whenStill(dialog.current).then(() => {
      if (current) gone.current();
    });
    return () => {
      current = false; // opened again on its way out
    };
  }, [dialog, open, gone]);
}
