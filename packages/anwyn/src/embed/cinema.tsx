import { useRef, type CSSProperties, type ReactElement, type ReactNode, type RefObject } from "react";
import { focusBack, watchPointed } from "../internal/focus-back";
import { createGrow, type Grow } from "../internal/grow";
import type { Theme } from "../internal/media";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { lockScroll } from "../internal/scroll-lock";

interface CinemaProps {
  phase: "open" | "leaving";
  title: string;
  closeLabel: string;
  theme: Theme;
  /** As in CSS, such as "16 / 9". */
  ratio: string;
  /** The still picture it grows from. */
  still: RefObject<HTMLElement | null>;
  onClose: () => void;
  /** Called when it's back in its place. */
  onGone: () => void;
  children: ReactNode;
}

/** The middle of the screen, over a darkened page. */
export function Cinema(props: CinemaProps): ReactElement {
  const { phase, title, closeLabel, theme, ratio, still, onClose, onGone, children } = props;
  const ref = useRef<HTMLDialogElement>(null);
  const grow = useRef<Grow | null>(null);
  const latest = useLatest({ onGone });

  useIsoLayoutEffect(() => {
    const dialog = ref.current;
    const home = still.current;
    if (!dialog) return;
    const hand = watchPointed(dialog);
    const unlock = lockScroll();
    dialog.showModal();
    const film = dialog.querySelector<HTMLElement>(".anwyn-embed-film");
    // Not the player: a key pressed in another site's frame never reaches us, Escape included.
    film?.focus({ preventScroll: true });
    const grows = createGrow({ dialog, picture: () => film, thumb: () => home, settle: () => () => undefined });
    grow.current = grows;
    return () => {
      hand.stop();
      grows.dispose();
      grow.current = null;
      unlock();
      dialog.close();
      focusBack(home, hand.pointed());
    };
  }, [still]);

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
      className="anwyn-embed-cinema"
      data-anwyn-theme={theme}
      data-anwyn-leaving={phase === "leaving" || undefined}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault(); // so it goes back, instead of vanishing
        onClose();
      }}
      onClose={() => {
        // The browser closed it by itself, as it does for a second Escape.
        if (phase === "open" && ref.current && !ref.current.open) onGone();
      }}
    >
      <div className="anwyn-embed-dark" />
      <div
        className="anwyn-embed-stage"
        style={{ "--ratio": `calc(${ratio})` } as CSSProperties}
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <div className="anwyn-embed-window">
          <div className="anwyn-embed-head">
            <p>{title}</p>
            <button type="button" aria-label={closeLabel} onClick={onClose}>
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M7 7l10 10M17 7L7 17" />
              </svg>
            </button>
          </div>
          {children}
        </div>
      </div>
    </dialog>
  );
}
