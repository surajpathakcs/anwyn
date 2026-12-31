import { useRef, type MouseEvent, type ReactElement, type ReactNode, type RefObject } from "react";
import { useIsoLayoutEffect } from "../internal/ref";
import { focusPressed } from "../internal/use-last-press";
import { grow } from "./grow";

interface SheetProps {
  card: RefObject<HTMLElement | null>;
  labelledBy: string;
  closeLabel: string;
  picture: ReactNode;
  children: ReactNode;
  /** Called when it has shrunk back into the card. */
  onClosed: () => void;
}

/** An opened card: a modal dialog that grows out of it. */
export function Sheet({ card, labelledBy, closeLabel, picture, children, onClosed }: SheetProps): ReactElement {
  const dialog = useRef<HTMLDialogElement>(null);

  useIsoLayoutEffect(() => {
    const el = dialog.current;
    if (!el || !card.current) return;
    focusPressed(card.current.querySelector<HTMLElement>(".anwyn-bento-words button"));
    el.showModal();
    void grow(el, card.current, "open");
    return () => el.close();
  }, [card]);

  const close = async (): Promise<void> => {
    const el = dialog.current;
    if (!el || !card.current) return;
    el.dataset.anwynClosing = "";
    if (await grow(el, card.current, "closed")) onClosed();
  };
  // The dialog itself is only hit beside its contents: on the backdrop.
  const onClick = (event: MouseEvent<HTMLDialogElement>): void => {
    if (event.target === event.currentTarget) void close();
  };

  return (
    <dialog
      ref={dialog}
      className="anwyn-bento-sheet"
      aria-labelledby={labelledBy}
      onClick={onClick}
      onCancel={(event) => {
        event.preventDefault(); // Escape shrinks it too, instead of snapping shut
        void close();
      }}
    >
      <div className="anwyn-bento-scroll">
        {picture === undefined || picture === null || picture === false ? null : (
          <div className="anwyn-bento-picture">{picture}</div>
        )}
        <div className="anwyn-bento-detail">{children}</div>
      </div>
      <button type="button" className="anwyn-bento-close" aria-label={closeLabel} onClick={() => void close()}>
        <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
          <path d="M6 6 18 18M18 6 6 18" />
        </svg>
      </button>
    </dialog>
  );
}
