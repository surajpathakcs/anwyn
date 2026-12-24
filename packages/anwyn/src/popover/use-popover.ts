// Whether a panel is open, what opens and closes it, and where the focus goes.
import { createContext, useContext, useEffect, useRef, useState, type RefObject } from "react";
import { watchOutside } from "../internal/outside";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { hasLayer, stopsIn, takesText } from "./focus";
import { stand } from "./stand";
import type { PopoverProps } from "./types";

/** How long a mouse rests before the panel opens, and how long it may be on its way there (ms). */
const REST = 120;
const FORGIVE = 220;

/** Whether the panel around this one is open. They close together. */
export const Around = createContext(true);

type Options = Pick<PopoverProps, "open" | "defaultOpen" | "onOpenChange"> &
  Required<Pick<PopoverProps, "side" | "align" | "openOn" | "arrow">>;

interface Parts {
  button: RefObject<HTMLElement | null>;
  shell: RefObject<HTMLDivElement | null>;
  panel: RefObject<HTMLDivElement | null>;
}

export interface PopoverState {
  isOpen: boolean;
  /** Open or still leaving. */
  isHere: boolean;
  /** Whether its contents are in the page: once it's shown, until it has left. */
  isFilled: boolean;
  close: () => void;
  /** Tab went past the end. */
  passed: () => void;
  press: (byFinger: boolean) => void;
  over: () => void;
  out: () => void;
  /** The button got the focus from the keyboard. */
  focus: () => void;
  /** Returns whether Escape was for this panel. */
  escape: () => boolean;
}

const isOut = (shell: HTMLElement): boolean => {
  try {
    return shell.matches(":popover-open");
  } catch {
    return false; // no such selector here
  }
};

/** Its own movement only: something that turns forever inside it must not keep it here. */
const whenGone = async (shell: HTMLElement): Promise<void> => {
  if ("getAnimations" in shell) await Promise.allSettled(shell.getAnimations().map((move) => move.finished));
};

export function usePopover({ button, shell, panel }: Parts, options: Options): PopoverState {
  const { open, defaultOpen = false, side, align, arrow, openOn } = options;
  const around = useContext(Around);
  const [own, setOwn] = useState(defaultOpen);
  const asked = open ?? own;
  const isOpen = asked && around;
  const [isHere, setHere] = useState(false);
  const latest = useLatest({ ...options, asked, isOpen });

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** Opened or kept by a press, so a mouse that leaves doesn't close it. */
  const pinned = useRef(false);
  const byFinger = useRef(false);
  /** The visitor has gone elsewhere, and the focus with them. */
  const wentAway = useRef(false);
  /** We're moving the focus ourselves. */
  const quiet = useRef(false);
  /** One that's open from the start takes no focus: nobody asked for it. */
  const unasked = useRef(isOpen);

  const change = (next: boolean): void => {
    clearTimeout(timer.current);
    if (next === latest.current.asked) return;
    setOwn(next);
    latest.current.onOpenChange?.(next);
  };
  const leave = (away: boolean): void => {
    wentAway.current = away;
    change(false);
  };
  const holdsFocus = (): boolean => shell.current?.contains(document.activeElement) ?? false;
  const goBack = (): void => {
    quiet.current = true;
    button.current?.focus({ preventScroll: true });
    quiet.current = false;
  };
  const escape = (): boolean => {
    if (!latest.current.isOpen || (shell.current && hasLayer(shell.current))) return false;
    leave(false);
    return true;
  };
  const verbs = useLatest({ leave, escape, change, goBack, holdsFocus });

  useEffect(() => {
    if (!around) verbs.current.change(false);
  }, [around, verbs]);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Shown first and filled second, so what's inside can measure itself and take the focus as it arrives.
  useIsoLayoutEffect(() => {
    const el = shell.current;
    if (!isOpen || !el) return;
    if ("showPopover" in el && !isOut(el)) el.showPopover();
    setHere(true);
  }, [isOpen, shell]);

  useIsoLayoutEffect(() => {
    if (!isHere || !isOpen || !button.current || !shell.current || !panel.current) return;
    return stand({
      button: button.current,
      shell: shell.current,
      panel: panel.current,
      options: () => ({ side, align, arrow }),
      onAway: () => verbs.current.leave(false),
    });
  }, [isHere, isOpen, side, align, arrow, button, shell, panel, verbs]);

  useIsoLayoutEffect(() => {
    if (!isHere || !isOpen) return;
    wentAway.current = false;
    const root = panel.current;
    if (root && openOn === "press" && !unasked.current && !verbs.current.holdsFocus()) {
      const first = stopsIn(root).at(0);
      // A finger that opens it isn't asking for the keyboard, which would cover half of the screen.
      (first && !(byFinger.current && takesText(first)) ? first : root).focus({ preventScroll: true });
    }
    unasked.current = false;
    return watchOutside({
      inside: () => [shell.current, button.current],
      onLeave: () => verbs.current.leave(true),
      onEscape: (event) => {
        if (verbs.current.escape()) event.preventDefault();
      },
    });
  }, [isHere, isOpen, openOn, shell, button, panel, verbs]);

  useIsoLayoutEffect(() => {
    const el = shell.current;
    if (!isHere || isOpen || !el) return;
    pinned.current = byFinger.current = false;
    if (!wentAway.current && verbs.current.holdsFocus()) verbs.current.goBack();
    let current = true;
    void whenGone(el).then(() => {
      if (!current) return;
      // A tap on nothing leaves the focus where it was, and that is about to go.
      if (verbs.current.holdsFocus()) verbs.current.goBack();
      if ("hidePopover" in el && isOut(el)) el.hidePopover();
      setHere(false);
    });
    return () => {
      current = false;
    };
  }, [isHere, isOpen, shell, verbs]);

  const later = (run: () => void, ms: number): void => {
    clearTimeout(timer.current);
    timer.current = setTimeout(run, ms);
  };

  return {
    isOpen,
    isHere: isHere || isOpen,
    isFilled: isHere,
    close: () => leave(false),
    passed: () => leave(true),
    escape,
    press: (finger) => {
      clearTimeout(timer.current);
      byFinger.current = finger;
      const keeps = openOn === "hover" && isOpen && !pinned.current;
      if (keeps) pinned.current = true;
      else if (isOpen) leave(false);
      else {
        pinned.current = true;
        change(true);
      }
    },
    over: () => {
      if (openOn !== "hover") return;
      if (isOpen) clearTimeout(timer.current);
      else later(() => change(true), REST);
    },
    out: () => {
      if (openOn !== "hover") return;
      clearTimeout(timer.current);
      if (!isOpen || pinned.current) return;
      later(() => {
        // Someone is reading it by keyboard.
        const { current: el } = button;
        const reading = holdsFocus() || (el !== null && el === document.activeElement && el.matches(":focus-visible"));
        if (!reading) leave(true);
      }, FORGIVE);
    },
    focus: () => {
      if (openOn === "hover" && !quiet.current) change(true);
    },
  };
}
