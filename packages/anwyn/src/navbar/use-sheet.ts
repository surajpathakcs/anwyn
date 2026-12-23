// Which panel is open, and the small waits a mouse gets.
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

const INTENT = 90;
const GRACE = 160;

export interface Sheet {
  open: string | null;
  /** The last one opened: still drawn while the sheet leaves. */
  shown: string | null;
  set: (id: string | null) => void;
  /** A click: closes what a click opened, but keeps what hovering had only just opened. */
  toggle: (id: string) => void;
  /** A mouse arrived on an entry, or left the lot (null). */
  hover: (id: string | null) => void;
  /** The mouse is on the sheet: whatever was about to happen doesn't. */
  stay: () => void;
}

export function useSheet(nav: RefObject<HTMLElement | null>): Sheet {
  const [state, setState] = useState<{ open: string | null; shown: string | null }>({ open: null, shown: null });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hovered = useRef(false);
  const open = useRef<string | null>(null);

  const stay = useCallback(() => clearTimeout(timer.current), []);
  const set = useCallback(
    (id: string | null): void => {
      stay();
      hovered.current = false;
      // Focus inside a panel that's about to leave goes back to its button.
      const panel = document.activeElement?.closest<HTMLElement>(".anwyn-navbar-panel");
      if (panel && nav.current?.contains(panel) && panel.dataset.anwynFor !== id)
        nav.current.querySelector<HTMLElement>('[aria-expanded="true"]')?.focus({ preventScroll: true });
      open.current = id;
      setState((was) => ({ open: id, shown: id ?? was.shown }));
    },
    [nav, stay],
  );
  const toggle = useCallback(
    (id: string): void => {
      if (open.current === id && hovered.current) {
        stay();
        hovered.current = false;
      } else set(open.current === id ? null : id);
    },
    [set, stay],
  );
  const hover = useCallback(
    (id: string | null): void => {
      stay();
      if (id === open.current) return;
      timer.current = setTimeout(
        () => {
          set(id);
          hovered.current = id !== null;
        },
        id === null ? GRACE : INTENT,
      );
    },
    [set, stay],
  );
  useEffect(() => stay, [stay]);

  return { ...state, set, toggle, hover, stay };
}
