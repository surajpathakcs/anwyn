import { useRef, type ReactElement, type RefObject } from "react";
import type { Theme } from "../internal/media";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { lockScroll } from "../internal/scroll-lock";
import { createGestures, type Gestures } from "./gestures";
import { createMotion, type Motion } from "./motion";
import { Slide } from "./slide";
import type { LightboxLabels, LightboxPhoto } from "./types";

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

/** Puts the focus back on the photo last shown, without a ring if a pointer was last in use. */
function focusThumb(root: HTMLElement | null, index: number, pointed: boolean): void {
  const at = root?.querySelector<HTMLElement>(`[data-anwyn-thumb="${String(index)}"]`);
  const el = at?.matches("button, a, [tabindex]") ? at : at?.querySelector<HTMLElement>("button, a, [tabindex]");
  if (!el) return;
  if (pointed) {
    el.setAttribute("data-anwyn-pointed", "");
    const clear = (): void => {
      el.removeAttribute("data-anwyn-pointed");
      el.removeEventListener("keydown", clear);
      el.removeEventListener("blur", clear);
    };
    el.addEventListener("keydown", clear);
    el.addEventListener("blur", clear);
  }
  el.focus({ preventScroll: true });
}

const Icon = ({ d }: { d: string }): ReactElement => (
  <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
    <path d={d} />
  </svg>
);

export function Viewer({ root, photos, index, open, labels, theme, show, close, onGone }: ViewerProps): ReactElement {
  const dialog = useRef<HTMLDialogElement>(null);
  const motion = useRef<Motion | null>(null);
  const gestures = useRef<Gestures | null>(null);
  const latest = useLatest({ index, count: photos.length, show, close, onGone });

  useIsoLayoutEffect(() => {
    const el = dialog.current;
    if (!el) return;
    const host = root.current;
    const moves = createMotion(el, () => thumbOf(host, latest.current.index));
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
    let pointed = true;
    const onPointer = (): void => {
      pointed = true;
    };
    const onKey = (): void => {
      pointed = false;
    };
    // Enter on a thumbnail opens it: that is a key too.
    if (document.activeElement?.matches(":focus-visible")) pointed = false;
    el.addEventListener("pointerdown", onPointer);
    el.addEventListener("keydown", onKey);
    return () => {
      el.removeEventListener("pointerdown", onPointer);
      el.removeEventListener("keydown", onKey);
      hands.dispose();
      moves.dispose();
      gestures.current = null;
      motion.current = null;
      unlock();
      el.close();
      focusThumb(host, latest.current.index, pointed);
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
