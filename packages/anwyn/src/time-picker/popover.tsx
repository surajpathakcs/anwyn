import { useRef, type KeyboardEvent, type ReactElement, type ReactNode, type RefObject } from "react";
import { followAnchor, viewSize } from "../internal/follow-anchor";
import { watchOutside } from "../internal/outside";
import { place } from "../internal/place";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { lockScroll } from "../internal/scroll-lock";
import { whenStill } from "../internal/still";

interface PopoverProps {
  id: string;
  label: string;
  /** A sheet from the bottom of a phone, rather than paper under the field. */
  sheet: boolean;
  closeLabel: string;
  anchor: RefObject<HTMLElement | null>;
  opener: RefObject<HTMLButtonElement | null>;
  leaving: boolean;
  /** Asked to close. `refocus` when the focus should go back to the button. */
  onClose: (refocus: boolean) => void;
  onGone: () => void;
  children: ReactNode;
}

export function Popover(props: PopoverProps): ReactElement {
  const { id, label, sheet, closeLabel, anchor, opener, leaving, onClose, children } = props;
  const ref = useRef<HTMLDivElement>(null);
  const close = useLatest(onClose);
  const gone = useLatest(props.onGone);

  /** After a press beside it: if the focus was dropped, the button takes it. */
  const rescue = useRef((): void => {
    const at = document.activeElement;
    if (!at || at === document.body || ref.current?.contains(at)) opener.current?.focus({ preventScroll: true });
  });

  useIsoLayoutEffect(() => {
    const el = ref.current;
    const field = anchor.current;
    if (!el || !field) return;
    if ("showPopover" in el) el.showPopover();
    const unlock = sheet ? lockScroll() : undefined;
    const leave = (): void => {
      // By the click, the press has put the focus wherever it was going to.
      document.addEventListener("click", rescue.current, { once: true });
      close.current(false);
    };
    const unwatch = watchOutside({
      inside: () => [el, opener.current],
      onLeave: leave,
      onEscape: (event) => {
        event.preventDefault();
        close.current(true);
      },
    });
    const unfollow = sheet
      ? undefined
      : followAnchor({
          anchor: field,
          panel: el,
          onAway: () => close.current(el.contains(document.activeElement)),
          lay: () => {
            const at = place({
              anchor: field.getBoundingClientRect(),
              size: { width: el.offsetWidth, height: el.offsetHeight },
              view: viewSize(),
              side: "bottom",
              align: "start",
              gap: 8,
              least: 200,
              rtl: getComputedStyle(field).direction === "rtl",
            });
            el.style.setProperty("--anwyn-time-x", `${at.left}px`);
            el.style.setProperty("--anwyn-time-y", `${at.top}px`);
            el.style.setProperty("--anwyn-time-room", `${at.room}px`);
            el.toggleAttribute("data-anwyn-above", at.side === "top");
          },
        });
    return () => {
      unwatch();
      unfollow?.();
      unlock?.();
      if ("hidePopover" in el) el.hidePopover();
    };
  }, [anchor, opener, close, sheet]);

  // Opened again on its way out.
  const left = useRef(false);
  useIsoLayoutEffect(() => {
    if (leaving) left.current = true;
    else if (left.current)
      ref.current?.querySelector<HTMLElement>("[data-anwyn-roving]")?.focus({ preventScroll: true });
  }, [leaving]);
  // Wheels don't take the focus by themselves, as the list does.
  useIsoLayoutEffect(() => {
    if (sheet) ref.current?.querySelector<HTMLElement>("[data-anwyn-roving]")?.focus({ preventScroll: true });
  }, [sheet]);

  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!leaving || !el) return;
    let current = true;
    void whenStill(el).then(() => {
      if (!current) return;
      rescue.current();
      gone.current();
    });
    return () => {
      current = false;
    };
  }, [leaving, gone]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === "Escape") {
      // A dialog around it stays open.
      event.stopPropagation();
      event.preventDefault();
      onClose(true);
    } else if (event.key === "Tab") {
      // From the list, the Tab carries on from the button. The sheet keeps it.
      if (!sheet) {
        onClose(true);
        return;
      }
      const all = [
        ...event.currentTarget.querySelectorAll<HTMLElement>('button:not([tabindex="-1"]), [tabindex="0"]'),
      ].filter((el) => !el.matches(":disabled"));
      event.preventDefault();
      const from = all.indexOf(document.activeElement as HTMLElement);
      all.at((from + (event.shiftKey ? -1 : 1)) % all.length)?.focus();
    }
  };

  return (
    <div
      ref={ref}
      id={id}
      popover="manual"
      role="dialog"
      aria-label={label}
      // A press on its bare paper keeps the focus here.
      tabIndex={-1}
      className="anwyn-time-pop"
      data-anwyn-sheet={sheet ? "" : undefined}
      data-anwyn-leaving={leaving ? "" : undefined}
      onKeyDown={onKeyDown}
      // The sheet's dim surround is this element too, so a tap there reaches nothing on the page.
      onClick={(event) => {
        if (sheet && event.target === event.currentTarget) onClose(true);
      }}
    >
      {sheet ? (
        <div className="anwyn-time-sheet">
          {children}
          <button type="button" className="anwyn-time-close" onClick={() => onClose(true)}>
            {closeLabel}
          </button>
        </div>
      ) : (
        children
      )}
    </div>
  );
}
