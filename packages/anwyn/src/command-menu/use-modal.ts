// Shows a dialog above the page while it's mounted, and tells when it has finished leaving.
import { useEffect, type RefObject } from "react";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { lockScroll } from "../internal/scroll-lock";
import { whenStill } from "../internal/still";

export function useModal(dialog: RefObject<HTMLDialogElement | null>, open: boolean, onGone: () => void): void {
  const gone = useLatest(onGone);

  useIsoLayoutEffect(() => {
    const el = dialog.current;
    if (!el) return;
    const unlock = lockScroll();
    el.showModal();
    return () => {
      unlock();
      el.close();
    };
  }, [dialog]);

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
