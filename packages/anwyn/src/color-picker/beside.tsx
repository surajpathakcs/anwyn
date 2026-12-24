import { useRef, type KeyboardEvent, type ReactElement, type ReactNode, type RefObject } from "react";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { subscribeScrollFrame } from "../internal/scroll";
import { place } from "./place";

interface BesideProps {
  id: string;
  label: string;
  /** The field it stands beside. */
  field: RefObject<HTMLElement | null>;
  /** The button that opened it, which gets the focus back. */
  opener: RefObject<HTMLElement | null>;
  leaving: boolean;
  onClose: () => void;
  /** Called when it has finished leaving. */
  onGone: () => void;
  children: ReactNode;
}

const STOPS = 'input:not([tabindex="-1"]), button:not([tabindex="-1"])';

/** The picker's paper, beside its field, above everything else on the page. */
export function Beside(props: BesideProps): ReactElement {
  const { id, label, field, opener, leaving, onClose, onGone, children } = props;
  const ref = useRef<HTMLDivElement>(null);
  const latest = useLatest({ onClose, onGone });

  useIsoLayoutEffect(() => {
    const el = ref.current;
    const from = field.current;
    if (!el || !from) return;
    if ("showPopover" in el) el.showPopover();
    const lay = (): void => {
      const page = document.documentElement;
      const at = place(
        from.getBoundingClientRect(),
        { width: el.offsetWidth, height: el.scrollHeight },
        { width: page.clientWidth || window.innerWidth, height: page.clientHeight || window.innerHeight },
        getComputedStyle(from).direction === "rtl",
      );
      el.style.left = `${at.left}px`;
      el.style.top = `${at.top}px`;
      el.style.maxHeight = `${at.room}px`;
      el.toggleAttribute("data-anwyn-above", at.above);
    };
    lay();
    const sizes = new ResizeObserver(lay);
    sizes.observe(el);
    sizes.observe(from);

    // A finger may be about to scroll: only a tap closes it.
    let touch: { id: number; x: number; y: number } | null = null;
    const isIn = (target: EventTarget | null): boolean =>
      target instanceof Node && (el.contains(target) || from.contains(target));
    const onDown = (event: PointerEvent): void => {
      touch = null;
      if (isIn(event.target)) return;
      if (event.pointerType === "touch") touch = { id: event.pointerId, x: event.clientX, y: event.clientY };
      else latest.current.onClose();
    };
    const onUp = (event: PointerEvent): void => {
      if (touch?.id !== event.pointerId) return;
      const far = Math.hypot(event.clientX - touch.x, event.clientY - touch.y);
      touch = null;
      if (far < 10) latest.current.onClose();
    };
    const onCancel = (): void => {
      touch = null;
    };
    const onFocus = (event: FocusEvent): void => {
      if (event.target !== document && !isIn(event.target)) latest.current.onClose();
    };
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("pointerup", onUp, true);
    document.addEventListener("pointercancel", onCancel, true);
    document.addEventListener("focusin", onFocus);
    const stopFollowing = subscribeScrollFrame(lay);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("pointerup", onUp, true);
      document.removeEventListener("pointercancel", onCancel, true);
      document.removeEventListener("focusin", onFocus);
      stopFollowing();
      sizes.disconnect();
      if ("hidePopover" in el) el.hidePopover();
    };
  }, [field, latest]);

  // On opening, and on being opened again on its way out.
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!leaving) {
      el.querySelector<HTMLElement>(STOPS)?.focus({ preventScroll: true });
      return;
    }
    const goBack = (): void => {
      if (el.contains(document.activeElement)) opener.current?.focus({ preventScroll: true });
    };
    let current = true;
    const moves = "getAnimations" in el ? el.getAnimations() : [];
    void Promise.allSettled(moves.map((move) => move.finished)).then(() => {
      if (!current) return;
      goBack();
      latest.current.onGone();
    });
    return () => {
      current = false;
    };
  }, [leaving, opener, latest]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.defaultPrevented) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation(); // a dialog around it stays open
      opener.current?.focus({ preventScroll: true });
      onClose();
    } else if (event.key === "Tab" && !event.shiftKey) {
      // Past the end. The browser goes on from here, to whatever comes after the field.
      if (event.target === [...event.currentTarget.querySelectorAll(STOPS)].at(-1)) onClose();
    }
  };

  return (
    <div
      ref={ref}
      id={id}
      role="dialog"
      aria-label={label}
      popover="manual"
      className="anwyn-color-pop"
      data-anwyn-leaving={leaving ? "" : undefined}
      onKeyDown={onKeyDown}
    >
      {children}
    </div>
  );
}
