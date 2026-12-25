// Opens a number's panel by a resting mouse, the keyboard's focus or a press, and keeps it beside the number.
import { useEffect, useRef, useState, type RefObject } from "react";
import { followAnchor, viewSize } from "../internal/follow-anchor";
import { watchOutside } from "../internal/outside";
import { SPARE, place } from "../internal/place";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import type { Store } from "./store";

/** How long a mouse rests before it opens, and how long it may be on its way there (ms). */
const REST = 120;
const FORGIVE = 220;
const GAP = 8;
const LEAST = 140;

export interface Panel {
  isOpen: boolean;
  /** Open or still leaving. */
  isHere: boolean;
  close: () => void;
  press: (byKey: boolean) => void;
  focus: () => void;
  over: () => void;
  out: () => void;
}

const isKeyFocus = (el: HTMLElement): boolean => {
  try {
    return el.matches(":focus-visible");
  } catch {
    return true;
  }
};

export function usePanel(
  button: RefObject<HTMLElement | null>,
  shell: RefObject<HTMLElement | null>,
  store: Store | undefined,
): Panel {
  const [isOpen, setOpen] = useState(false);
  const [isHere, setHere] = useState(false);
  if (isOpen && !isHere) setHere(true);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** Opened or kept by a press, so a mouse that leaves doesn't close it. */
  const pinned = useRef(false);
  /** We're moving the focus ourselves. */
  const quiet = useRef(false);

  const change = (next: boolean): void => {
    clearTimeout(timer.current);
    if (!next) pinned.current = false;
    setOpen(next);
  };
  const holds = (): boolean => shell.current?.contains(document.activeElement) ?? false;
  const back = (): void => {
    quiet.current = true;
    button.current?.focus({ preventScroll: true });
    quiet.current = false;
  };
  const close = (): void => {
    if (holds()) back();
    change(false);
  };
  const latest = useLatest({ close, back, holds, leave: () => change(false) });

  useEffect(() => () => clearTimeout(timer.current), []);

  useIsoLayoutEffect(() => {
    const el = shell.current;
    const from = button.current;
    if (!isOpen || !el || !from) return;
    if ("showPopover" in el && !el.matches(":popover-open")) el.showPopover();
    const lay = (): void => {
      const view = viewSize();
      el.style.setProperty("--anwyn-sources-view", `${view.width - 2 * SPARE}px`);
      const spot = place({
        anchor: from.getBoundingClientRect(),
        size: { width: el.offsetWidth, height: el.scrollHeight + 2 },
        view,
        side: "bottom",
        align: "center",
        gap: GAP,
        least: LEAST,
        rtl: getComputedStyle(from).direction === "rtl",
      });
      el.style.setProperty("--anwyn-sources-room", `${spot.room}px`);
      el.style.left = `${spot.left}px`;
      // Over its number it's held by its foot, so that it grows upwards.
      const top = spot.side === "top";
      el.style.top = top ? "auto" : `${spot.top}px`;
      el.style.bottom = top ? `${view.height - from.getBoundingClientRect().top + GAP}px` : "auto";
      el.style.transformOrigin = `${spot.origin.x}px ${top ? "100%" : "0"}`;
      el.dataset.anwynSide = spot.side;
    };
    const stop = [
      followAnchor({ anchor: from, panel: el, lay, onAway: () => latest.current.close() }),
      watchOutside({
        inside: () => [shell.current, button.current],
        onLeave: () => latest.current.leave(),
        onEscape: (event) => {
          event.preventDefault();
          latest.current.close();
        },
      }),
      store?.only(() => latest.current.leave()),
    ];
    return () => stop.forEach((end) => end?.());
  }, [isOpen, shell, button, store, latest]);

  // Out of the page once it has faded. Opened again before that, it turns round.
  useIsoLayoutEffect(() => {
    const el = shell.current;
    if (!isHere || isOpen || !el) return;
    let current = true;
    const moves = "getAnimations" in el ? el.getAnimations().map((move) => move.finished) : [];
    void Promise.allSettled(moves).then(() => {
      if (!current) return;
      if (latest.current.holds()) latest.current.back();
      setHere(false);
    });
    return () => {
      current = false;
    };
  }, [isHere, isOpen, shell, latest]);

  const later = (run: () => void, ms: number): void => {
    clearTimeout(timer.current);
    timer.current = setTimeout(run, ms);
  };
  return {
    isOpen,
    isHere,
    close,
    press: (byKey) => {
      if (isOpen && (pinned.current || byKey)) {
        close();
        return;
      }
      // A mouse that opened it by resting keeps it open by pressing.
      change(true);
      pinned.current = true;
    },
    focus: () => {
      if (!quiet.current && button.current && isKeyFocus(button.current)) change(true);
    },
    over: () => {
      if (isOpen) clearTimeout(timer.current);
      else later(() => change(true), REST);
    },
    out: () => {
      clearTimeout(timer.current);
      if (!isOpen || pinned.current) return;
      later(() => {
        const el = button.current;
        const reading = holds() || (el !== null && el === document.activeElement && isKeyFocus(el));
        if (!reading) change(false);
      }, FORGIVE);
    },
  };
}
