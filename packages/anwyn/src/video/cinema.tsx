import { useRef, type CSSProperties, type ReactElement, type ReactNode, type RefObject } from "react";
import { focusBack, watchPointed } from "../internal/focus-back";
import { createGrow, type Grow } from "../internal/grow";
import type { Theme } from "../internal/media";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { lockScroll } from "../internal/scroll-lock";
import { createPull, settle } from "./pull";

/** "ready" waits, closed and out of sight, with the film's first frame. */
export type Phase = "ready" | "open" | "leaving";

interface CinemaProps {
  phase: Phase;
  title: string;
  theme: Theme;
  /** The film's shape, width by height. */
  ratio: number;
  /** The still picture it grows from. */
  still: RefObject<HTMLElement | null>;
  onClose: () => void;
  /** Called when it's back in its place. */
  onGone: () => void;
  children: ReactNode;
}

/** The middle of the screen, over a darkened page. */
export function Cinema({ phase, title, theme, ratio, still, onClose, onGone, children }: CinemaProps): ReactElement {
  const ref = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const grow = useRef<Grow | null>(null);
  const latest = useLatest({ onClose, onGone });
  const isOpen = phase !== "ready";

  useIsoLayoutEffect(() => {
    const dialog = ref.current;
    const room = stage.current;
    const home = still.current;
    if (!isOpen || !dialog || !room) return;
    const hand = watchPointed(dialog);
    const unlock = lockScroll();
    dialog.showModal();
    const frame = room.querySelector<HTMLElement>(".anwyn-video-frame");
    frame?.focus({ preventScroll: true });
    const pull = createPull(dialog, room, () => latest.current.onClose());
    const grows = createGrow({
      dialog,
      picture: () => frame,
      thumb: () => home,
      settle: () => settle(dialog, room),
    });
    grow.current = grows;
    return () => {
      hand.stop();
      pull.dispose();
      grows.dispose();
      grow.current = null;
      settle(dialog, room)();
      unlock();
      dialog.close();
      focusBack(home, hand.pointed());
    };
  }, [isOpen, still, latest]);

  useIsoLayoutEffect(() => {
    const grows = grow.current;
    if (!grows) return;
    if (phase === "open") {
      grows.lift(still.current);
      void grows.play("in");
    } else
      void grows.play("out").then((finished) => {
        if (finished) latest.current.onGone();
      });
  }, [phase, still, latest]);

  return (
    <dialog
      ref={ref}
      className="anwyn-video-cinema"
      data-anwyn-theme={theme}
      data-anwyn-leaving={phase === "leaving" || undefined}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault(); // so it goes back, instead of vanishing
        onClose();
      }}
      onClose={() => {
        // The browser closed it by itself, as it does for a second Escape.
        if (phase === "open" && ref.current && !ref.current.open) {
          onClose();
          onGone();
        }
      }}
    >
      <div className="anwyn-video-dark" />
      <div
        ref={stage}
        className="anwyn-video-stage"
        style={{ "--ratio": ratio } as CSSProperties}
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        {children}
      </div>
    </dialog>
  );
}
