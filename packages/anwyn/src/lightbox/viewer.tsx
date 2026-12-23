import { useRef, type ReactElement, type RefObject } from "react";
import { focusBack, watchPointed } from "../internal/focus-back";
import { createGrow, type Grow } from "../internal/grow";
import type { Theme } from "../internal/media";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { lockScroll } from "../internal/scroll-lock";
import { createGestures, type Gestures } from "./gestures";
import { Slide } from "./slide";
import type { LightboxLabels, LightboxPhoto } from "./types";

const PICTURE = "[data-anwyn-current] .anwyn-lightbox-picture";

interface ViewerProps {
  root: RefObject<HTMLElement | null>;
  photos: readonly LightboxPhoto[];
  index: number;
  open: boolean;
  labels: LightboxLabels;
  theme: Theme;
  show: (index: number) => void;
  close: () => void;
  /** Called when it has finished leaving. */
  onGone: () => void;
}

/** The thumbnail of a photo: its picture if it has one, else whatever was put there. */
function thumbOf(root: HTMLElement | null, index: number): HTMLElement | null {
  const at = root?.querySelector<HTMLElement>(`[data-anwyn-thumb="${String(index)}"]`);
  if (!at) return null;
  // The default button is the shape; your own layout is wrapped in a box that has none.
  if (at.matches(".anwyn-lightbox-thumb")) return at;
  return at.querySelector("img") ?? (at.firstElementChild as HTMLElement | null);
}

/** What to focus for a photo: the thumbnail, or whatever can be in there. */
function focusable(root: HTMLElement | null, index: number): HTMLElement | null | undefined {
  const at = root?.querySelector<HTMLElement>(`[data-anwyn-thumb="${String(index)}"]`);
  return at?.matches("button, a, [tabindex]") ? at : at?.querySelector<HTMLElement>("button, a, [tabindex]");
}

/** Puts the opened photo at rest at once, wherever a hand had it. */
function settle(dialog: HTMLElement): () => void {
  const stage = dialog.querySelector<HTMLElement>(".anwyn-lightbox-stage");
  const picture = dialog.querySelector<HTMLElement>(PICTURE);
  stage?.setAttribute("data-anwyn-held", "");
  if (picture) picture.style.transform = "";
  for (const name of ["--anwyn-lightbox-y", "--anwyn-lightbox-pull"]) stage?.style.removeProperty(name);
  dialog.style.removeProperty("--anwyn-lightbox-dim");
  return () => stage?.removeAttribute("data-anwyn-held");
}

const Icon = ({ d }: { d: string }): ReactElement => (
  <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
    <path d={d} />
  </svg>
);

export function Viewer({ root, photos, index, open, labels, theme, show, close, onGone }: ViewerProps): ReactElement {
  const dialog = useRef<HTMLDialogElement>(null);
  const motion = useRef<Grow | null>(null);
  const gestures = useRef<Gestures | null>(null);
  const latest = useLatest({ index, count: photos.length, show, close, onGone });

  useIsoLayoutEffect(() => {
    const el = dialog.current;
    if (!el) return;
    const host = root.current;
    const moves = createGrow({
      dialog: el,
      picture: () => el.querySelector<HTMLElement>(PICTURE),
      thumb: () => thumbOf(host, latest.current.index),
      settle: () => settle(el),
    });
    motion.current = moves;
    const unlock = lockScroll();
    el.showModal();
    // The dialog itself, so no button wears a ring before a key is pressed.
    el.focus({ preventScroll: true });
    const hands = createGestures({
      dialog: el,
      at: () => latest.current,
      show: (to) => latest.current.show(to),
      close: () => latest.current.close(),
    });
    gestures.current = hands;
    const hand = watchPointed(el);
    return () => {
      hand.stop();
      hands.dispose();
      moves.dispose();
      gestures.current = null;
      motion.current = null;
      unlock();
      el.close();
      focusBack(focusable(host, latest.current.index), hand.pointed());
    };
  }, [root, latest]);

  useIsoLayoutEffect(() => {
    if (open) void motion.current?.play("in");
    else
      void motion.current?.play("out").then((finished) => {
        if (finished) latest.current.onGone();
      });
  }, [open, latest]);

  useIsoLayoutEffect(() => {
    gestures.current?.reset();
    motion.current?.lift(thumbOf(root.current, index));
  }, [index, root]);

  const caption = photos[index].caption;
  return (
    <dialog
      ref={dialog}
      className="anwyn-lightbox-viewer"
      data-anwyn-theme={theme}
      data-anwyn-leaving={!open || undefined}
      aria-label={labels.viewer}
      tabIndex={-1}
      onCancel={(event) => {
        event.preventDefault(); // so it leaves, instead of vanishing
        close();
      }}
      onClose={() => {
        // The browser closed it by itself, as it does for a second Escape.
        if (open && dialog.current && !dialog.current.open) {
          close();
          onGone();
        }
      }}
    >
      <div className="anwyn-lightbox-shade" />
      <div className="anwyn-lightbox-stage">
        {[index - 1, index, index + 1].map((i) =>
          i >= 0 && i < photos.length ? <Slide key={i} photo={photos[i]} away={i - index} /> : null,
        )}
      </div>
      <p className="anwyn-lightbox-count" aria-live="polite">
        {labels.count(index + 1, photos.length)}
      </p>
      <button type="button" className="anwyn-lightbox-close" aria-label={labels.close} onClick={close}>
        <Icon d="M6 6 18 18M18 6 6 18" />
      </button>
      {photos.length > 1 ? (
        <>
          <button
            type="button"
            className="anwyn-lightbox-back"
            aria-label={labels.previous}
            aria-disabled={index === 0}
            onClick={() => {
              if (index > 0) show(index - 1);
            }}
          >
            <Icon d="M14.5 5.5 8 12l6.5 6.5" />
          </button>
          <button
            type="button"
            className="anwyn-lightbox-on"
            aria-label={labels.next}
            aria-disabled={index === photos.length - 1}
            onClick={() => {
              if (index < photos.length - 1) show(index + 1);
            }}
          >
            <Icon d="M9.5 5.5 16 12l-6.5 6.5" />
          </button>
        </>
      ) : null}
      {caption !== undefined ? <p className="anwyn-lightbox-caption">{caption}</p> : null}
    </dialog>
  );
}
