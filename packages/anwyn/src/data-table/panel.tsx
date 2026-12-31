// A small panel beside the button that opened it.
import { useEffect, useRef, type KeyboardEvent, type ReactElement, type ReactNode, type RefObject } from "react";
import { watchOutside } from "../internal/outside";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { useSideList } from "../internal/use-side-list";

const STOPS = "button:not(:disabled), input:not(:disabled), select";

interface PanelProps {
  /** What's in it, such as "columns". Null is closed. */
  open: string | null;
  label: string;
  /** What it was opened by. */
  opener: RefObject<HTMLElement | null>;
  onClose: () => void;
  children: ReactNode;
}

export function Panel({ open, label, opener, onClose, children }: PanelProps): ReactElement | null {
  const shell = useRef<HTMLDivElement>(null);
  const latest = useLatest(onClose);
  const isOpen = open !== null;
  const phase = useSideList({ isOpen, panel: shell, field: opener, onAway: onClose });

  useIsoLayoutEffect(() => {
    const el = shell.current;
    if (!isOpen || !el) return;
    const first = el.querySelector<HTMLElement>(STOPS);
    // A finger isn't asking for the keyboard, which would cover half of the screen.
    const isTyped = first?.matches('input:not([type="checkbox"])') && window.matchMedia("(pointer: coarse)").matches;
    (first && !isTyped ? first : el).focus({ preventScroll: true });
  }, [isOpen, open]);

  useEffect(() => {
    if (!isOpen) return;
    const back = opener.current;
    return watchOutside({
      inside: () => [shell.current, back],
      onLeave: () => latest.current(),
      onEscape: (event) => {
        event.preventDefault();
        back?.focus({ preventScroll: true });
        latest.current();
      },
    });
  }, [isOpen, opener, latest]);

  if (phase === "closed") return null;

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key !== "Tab") return;
    const stops = [...event.currentTarget.querySelectorAll<HTMLElement>(STOPS)];
    const next = stops.findIndex((stop) => stop === event.target) + (event.shiftKey ? -1 : 1);
    if (next >= 0 && next < stops.length) return;
    // On from its button, as if it had never been there. Backwards it stops at the button.
    opener.current?.focus({ preventScroll: true });
    if (event.shiftKey) event.preventDefault();
    onClose();
  };
  return (
    <div
      ref={shell}
      popover="manual"
      role="dialog"
      aria-label={label}
      tabIndex={-1}
      className="anwyn-data-table-panel"
      data-open={isOpen || undefined}
      onKeyDown={onKeyDown}
    >
      {isOpen ? children : null}
    </div>
  );
}
