import { useRef, type PointerEvent, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { useMergedRefs } from "../internal/ref";
import type { DialogProps, DialogSide } from "./types";
import { usePresence } from "./use-presence";
import { usePull } from "./use-pull";

interface PanelProps extends Omit<DialogProps, "side"> {
  side: DialogSide;
  lastPress: () => HTMLElement | null;
  /** Called when it has finished leaving. */
  onGone: () => void;
}

/** The dialog itself, from the moment it opens until it has left. */
export function Panel({
  open,
  onClose,
  title,
  text,
  children,
  side,
  closeLabel = "Close",
  theme = "auto",
  lastPress,
  onGone,
  className,
  ref,
  onCancel,
  onClick,
  onPointerDown,
  ...rest
}: PanelProps): ReactElement {
  const dialog = useRef<HTMLDialogElement>(null);
  const merged = useMergedRefs(dialog, ref);
  const id = useDomId("anwyn-dialog");
  const pressedOutside = useRef(false);
  usePresence(dialog, { open, side, hasBody: children !== undefined, lastPress, onGone });
  const pull = usePull(dialog, side, onClose);

  // The dialog itself is only hit beside its contents: on the backdrop. A press that began
  // inside, such as selecting text, doesn't count.
  const isOutside = (event: { target: EventTarget; currentTarget: EventTarget }): boolean =>
    event.target === event.currentTarget;

  return (
    <dialog
      {...rest}
      ref={merged}
      className={cx("anwyn-dialog", className)}
      data-anwyn-theme={theme}
      data-side={side}
      data-leaving={!open || undefined}
      aria-labelledby={`${id}-title`}
      aria-describedby={text !== undefined ? `${id}-text` : undefined}
      onPointerDown={(event: PointerEvent<HTMLDialogElement>) => {
        onPointerDown?.(event);
        pressedOutside.current = isOutside(event);
      }}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented && isOutside(event) && pressedOutside.current) onClose();
      }}
      onCancel={(event) => {
        onCancel?.(event);
        if (event.defaultPrevented || !isOutside(event)) return; // a file input inside cancels too
        event.preventDefault(); // so it leaves, instead of vanishing
        onClose();
      }}
      onClose={(event) => {
        // The browser closed it by itself, as it does for a second Escape or a form with method="dialog".
        // It says so late: if it's open again by then, as when StrictMode mounts it twice, that's old news.
        if (isOutside(event) && open && !event.currentTarget.open) {
          onClose();
          onGone();
        }
      }}
    >
      <div className="anwyn-dialog-panel">
        <header className="anwyn-dialog-head" onPointerDown={side === "center" ? undefined : pull}>
          <h2 id={`${id}-title`}>{title}</h2>
          {text !== undefined ? <p id={`${id}-text`}>{text}</p> : null}
        </header>
        {children !== undefined ? <div className="anwyn-dialog-body">{children}</div> : null}
        {/* Last, so the focus starts on what the dialog is about. */}
        <button type="button" className="anwyn-dialog-close" aria-label={closeLabel} onClick={onClose}>
          <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
            <path d="M6 6 18 18M18 6 6 18" />
          </svg>
        </button>
      </div>
    </dialog>
  );
}
