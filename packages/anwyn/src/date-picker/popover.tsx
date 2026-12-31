import { useRef, type KeyboardEvent, type ReactElement, type ReactNode, type RefObject } from "react";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { whenStill } from "../internal/still";
import { place } from "./place";

interface PopoverProps {
  id: string;
  label: string;
  closeLabel: string;
  /** The field it stands under. */
  anchor: RefObject<HTMLElement | null>;
  /** The button that opened it, which gets the focus back. */
  opener: RefObject<HTMLElement | null>;
  leaving: boolean;
  /** The caret is in the field, and stays there. */
  typing: boolean;
  /** Asked to close. `refocus` when the focus should go back to the button. */
  onClose: (refocus: boolean) => void;
  /** Called when it has finished leaving. */
  onGone: () => void;
  children: ReactNode;
}

const REACHABLE = 'button:not([tabindex="-1"])';

/** The calendar's paper: under the field, or a sheet from the bottom of a narrow screen. */
/** Where it's a sheet from below, over a dimmed page. The same as in date-picker.css. */
const SHEET = "(width < 30em)";

/** The click that this press ends in, if any, does nothing. */
function swallowClick(): void {
  const over = new AbortController();
  const stop = (event: MouseEvent): void => {
    event.preventDefault();
    event.stopPropagation();
    over.abort();
  };
  document.addEventListener("click", stop, { capture: true, signal: over.signal });
  document.addEventListener("pointerdown", () => over.abort(), { capture: true, signal: over.signal });
  setTimeout(() => over.abort(), 700);
}

export function Popover(props: PopoverProps): ReactElement {
  const { id, label, closeLabel, anchor, opener, leaving, typing, onClose, onGone, children } = props;
  const ref = useRef<HTMLDivElement>(null);
  const close = useLatest(onClose);
  const gone = useLatest(onGone);

  useIsoLayoutEffect(() => {
    const el = ref.current;
    const field = anchor.current;
    if (!el || !field) return;
    if ("showPopover" in el) el.showPopover();
    const lay = (): void => {
      const at = place({
        view: { width: document.documentElement.clientWidth, height: window.innerHeight },
        field: field.getBoundingClientRect(),
        size: { width: el.offsetWidth, height: el.offsetHeight },
        rtl: getComputedStyle(field).direction === "rtl",
      });
      el.style.setProperty("--anwyn-date-x", `${at.left}px`);
      el.style.setProperty("--anwyn-date-y", `${at.top}px`);
      el.toggleAttribute("data-anwyn-above", at.above);
    };
    lay();

    const outside = (event: PointerEvent): void => {
      const { target, clientX: x, clientY: y } = event;
      if (!(target instanceof Node) || opener.current?.contains(target) || field.contains(target)) return;
      // A press on the backdrop is reported as one on the popover itself.
      const box = el.getBoundingClientRect();
      const beside = target === el && (x < box.left || x > box.right || y < box.top || y > box.bottom);
      if (!beside && el.contains(target)) return;
      // Browsers let a press through a popover's backdrop, so what's beneath the dimmed page would be pressed too.
      if (matchMedia(SHEET).matches) swallowClick();
      close.current(false);
    };
    // The Tab key can walk out of the field and past the calendar.
    const left = ({ target }: FocusEvent): void => {
      if (target instanceof Node && !el.contains(target) && !field.contains(target)) close.current(false);
    };
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("focusin", left);
    window.addEventListener("scroll", lay, true);
    window.addEventListener("resize", lay);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("focusin", left);
      window.removeEventListener("scroll", lay, true);
      window.removeEventListener("resize", lay);
      if ("hidePopover" in el) el.hidePopover();
    };
  }, [anchor, opener, close]);

  // On opening, and on being opened again on its way out.
  useIsoLayoutEffect(() => {
    if (!leaving && !typing)
      ref.current?.querySelector<HTMLElement>("[data-anwyn-roving]")?.focus({ preventScroll: true });
  }, [leaving, typing]);

  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!leaving || !el) return;
    let current = true;
    void whenStill(el).then(() => {
      if (current) gone.current();
    });
    return () => {
      current = false;
    };
  }, [leaving, gone]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === "Escape" && !event.defaultPrevented) {
      // A dialog around it stays open.
      event.stopPropagation();
      event.preventDefault();
      onClose(true);
    } else if (event.key === "Tab") {
      const all = [...event.currentTarget.querySelectorAll<HTMLElement>(REACHABLE)].filter(
        (el) => !el.closest("[inert]") && (!("checkVisibility" in el) || el.checkVisibility()),
      );
      const from = all.indexOf(document.activeElement as HTMLElement);
      event.preventDefault();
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
      className="anwyn-date-pop"
      data-anwyn-leaving={leaving ? "" : undefined}
      onKeyDown={onKeyDown}
    >
      {children}
      <button type="button" className="anwyn-date-close" onClick={() => onClose(true)}>
        {closeLabel}
      </button>
    </div>
  );
}
