// The column as a drawer: a modal dialog, or one that stays within its frame.
import { useRef, type KeyboardEvent, type ReactElement, type ReactNode } from "react";
import { focusBack } from "../internal/focus-back";
import { prefersReducedMotion } from "../internal/media";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { lockScroll } from "../internal/scroll-lock";
import { usePull } from "./use-pull";

interface DrawerProps {
  open: boolean;
  contained: boolean;
  label: string;
  closeLabel: string;
  onClose: () => void;
  lastPress: () => HTMLElement | null;
  /** Called when it has finished leaving. */
  onGone: () => void;
  children: ReactNode;
}

const REACH = 'a[href], button:not(:disabled), input, select, textarea, [tabindex]:not([tabindex="-1"])';

export function Drawer({
  open,
  contained,
  label,
  closeLabel,
  onClose,
  lastPress,
  onGone,
  children,
}: DrawerProps): ReactElement {
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const gone = useLatest(onGone);
  const pull = usePull(onClose);

  useIsoLayoutEffect(() => {
    const el = dialog.current;
    if (!el) return;
    const opener = lastPress() ?? (document.activeElement as HTMLElement | null);
    const pointed = !opener?.matches(":focus-visible");
    const unlock = contained ? undefined : lockScroll();
    if (contained) el.setAttribute("open", "");
    else el.showModal();
    const first = el.querySelector<HTMLElement>('[aria-current="page"]:not([inert] *)');
    (first ?? el.querySelector<HTMLElement>(".anwyn-sidebar-row"))?.focus({ preventScroll: true });
    return () => {
      unlock?.();
      if (contained) el.removeAttribute("open");
      else el.close();
      focusBack(opener?.isConnected ? opener : null, pointed);
    };
  }, [contained, lastPress]);

  useIsoLayoutEffect(() => {
    const el = dialog.current;
    const sheet = panel.current;
    if (!el || !sheet) return;
    if (prefersReducedMotion()) {
      if (!open) gone.current();
      return;
    }
    const off = getComputedStyle(sheet).direction === "rtl" ? "100% 0" : "-100% 0";
    const home = sheet.style.translate || "0 0";
    const timing: KeyframeAnimationOptions = {
      duration: open ? 360 : 260,
      easing: "cubic-bezier(0.2, 0.9, 0.2, 1)",
      fill: open ? "none" : "forwards",
    };
    const moves = [
      sheet.animate({ translate: open ? [off, "0 0"] : [home, off] }, timing),
      // One keyframe: the other end is the stylesheet's own.
      el.animate([{ backgroundColor: "transparent", offset: open ? 0 : 1 }], timing),
    ];
    if (!open)
      moves[0].finished.then(
        () => gone.current(),
        () => undefined, // opened again on the way out
      );
    return () => {
      for (const move of moves) move.cancel();
    };
  }, [open, gone]);

  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>): void => {
    if (event.defaultPrevented) return;
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    }
    if (event.key !== "Tab") return;
    const all = [...event.currentTarget.querySelectorAll<HTMLElement>(REACH)].filter((el) => !el.closest("[inert]"));
    const at = all.indexOf(document.activeElement as HTMLElement);
    if (event.shiftKey ? at > 0 : at < all.length - 1) return;
    event.preventDefault();
    all.at(event.shiftKey ? -1 : 0)?.focus();
  };

  return (
    <dialog
      ref={dialog}
      className="anwyn-sidebar-drawer"
      aria-label={label}
      onKeyDown={onKeyDown}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // The browser may close it by itself on a second Escape.
      onClose={() => {
        if (open && !dialog.current?.open) {
          onClose();
          onGone();
        }
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div ref={panel} className="anwyn-sidebar-panel" onPointerDown={pull}>
        {children}
        <button type="button" className="anwyn-sidebar-close" aria-label={closeLabel} onClick={onClose}>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M6 6 18 18M18 6 6 18" />
          </svg>
        </button>
      </div>
    </dialog>
  );
}
