import { useRef, type KeyboardEvent, type ReactElement, type ReactNode, type RefObject } from "react";
import { followAnchor, viewSize } from "../internal/follow-anchor";
import { watchOutside } from "../internal/outside";
import { place } from "../internal/place";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";

interface BesideProps {
  id: string;
  label: string;
  /** The field it stands beside. */
  field: RefObject<HTMLElement | null>;
  /** The button that opened it, which gets the focus back. */
  opener: RefObject<HTMLButtonElement | null>;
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
    if (!el) return;
    if ("showPopover" in el) el.showPopover();
    return () => {
      if ("hidePopover" in el) el.hidePopover();
    };
  }, []);

  useIsoLayoutEffect(() => {
    const el = ref.current;
    const from = field.current;
    if (!el || !from || leaving) return;
    const close = (): void => latest.current.onClose();
    const lay = (): void => {
      const at = place({
        anchor: from.getBoundingClientRect(),
        size: { width: el.offsetWidth, height: el.scrollHeight },
        view: viewSize(),
        side: "bottom",
        align: "start",
        gap: 8,
        least: 240,
        rtl: getComputedStyle(from).direction === "rtl",
      });
      el.style.left = `${at.left}px`;
      el.style.top = `${at.top}px`;
      el.style.maxHeight = `${at.room}px`;
      el.toggleAttribute("data-anwyn-above", at.side === "top");
    };
    const stopFollowing = followAnchor({ anchor: from, panel: el, lay, onAway: close });
    const stopWatching = watchOutside({
      inside: () => [el, from],
      onLeave: close,
      // With the focus on nothing. The field hears it everywhere else.
      onEscape: (event) => {
        event.preventDefault();
        close();
      },
    });
    // A fieldset around it can be disabled too, and says so only in its own attribute.
    const off = new MutationObserver(() => {
      if (opener.current?.matches(":disabled")) close();
    });
    off.observe(from.getRootNode(), { subtree: true, attributeFilter: ["disabled"] });
    return () => {
      stopFollowing();
      stopWatching();
      off.disconnect();
    };
  }, [field, opener, latest, leaving]);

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
    if (event.defaultPrevented || event.key !== "Tab" || event.shiftKey) return;
    // Past the end. The browser goes on from here, to whatever comes after the field.
    if (event.target === [...event.currentTarget.querySelectorAll(STOPS)].at(-1)) onClose();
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
