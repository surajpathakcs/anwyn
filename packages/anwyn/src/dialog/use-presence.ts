// Shows the dialog, and moves it in and out as `open` changes.
import { useRef, type RefObject } from "react";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { createMotion, type Motion } from "./motion";
import { lockScroll } from "../internal/scroll-lock";
import { focusPressed } from "../internal/use-last-press";
import type { DialogSide } from "./types";

interface Presence {
  open: boolean;
  side: DialogSide;
  hasBody: boolean;
  lastPress: () => HTMLElement | null;
  onGone: () => void;
}

export function usePresence(
  dialog: RefObject<HTMLDialogElement | null>,
  { open, side, hasBody, lastPress, onGone }: Presence,
): void {
  const motion = useRef<Motion | null>(null);
  const gone = useLatest(onGone);
  const at = useLatest(side);

  useIsoLayoutEffect(() => {
    const el = dialog.current;
    if (!el) return;
    const pressed = lastPress();
    focusPressed(pressed);
    const moves = createMotion(el, pressed);
    motion.current = moves;
    const unlock = lockScroll();
    el.showModal();
    return () => {
      moves.dispose();
      motion.current = null;
      unlock();
      el.close();
    };
  }, [dialog, lastPress]);

  useIsoLayoutEffect(() => {
    if (open) void motion.current?.play("in", at.current);
    else
      void motion.current?.play("out", at.current).then((finished) => {
        if (finished) gone.current();
      });
  }, [open, at, gone]);

  // Again if it gains or loses its body, which is what is watched.
  useIsoLayoutEffect(() => motion.current?.followSize(), [hasBody]);
}
