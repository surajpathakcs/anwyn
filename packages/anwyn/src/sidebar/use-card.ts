// The small card beside a row: when it shows, and when it goes.
import { useCallback, useEffect, useRef, useState } from "react";

const REST = 120;
const GRACE = 180;

export interface Shown {
  /** The top-level item it's about. */
  id: string;
  row: HTMLElement;
  /** Opened by a press: it stays when the mouse leaves. */
  held: boolean;
  /** Opened by a key: the focus goes in. */
  focus: boolean;
}

export interface Card {
  shown: Shown | null;
  press: (id: string, row: HTMLElement, key: boolean) => void;
  /** The mouse or the focus came to a row. `now` skips the wait. */
  rest: (id: string, row: HTMLElement, now?: boolean) => void;
  leave: () => void;
  stay: () => void;
  close: () => void;
}

export function useCard(): Card {
  const [shown, setShown] = useState<Shown | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const stay = useCallback(() => clearTimeout(timer.current), []);
  const close = useCallback(() => {
    stay();
    setShown(null);
  }, [stay]);
  const press = useCallback(
    (id: string, row: HTMLElement, key: boolean) => {
      stay();
      setShown((was) => (was?.id === id && was.held ? null : { id, row, held: true, focus: key }));
    },
    [stay],
  );
  const rest = useCallback(
    (id: string, row: HTMLElement, now = false) => {
      stay();
      const show = (): void => setShown((was) => (was?.id === id ? was : { id, row, held: false, focus: false }));
      if (now) show();
      else timer.current = setTimeout(show, REST);
    },
    [stay],
  );
  const leave = useCallback(() => {
    stay();
    timer.current = setTimeout(() => setShown((was) => (was?.held ? was : null)), GRACE);
  }, [stay]);
  useEffect(() => stay, [stay]);

  useEffect(() => {
    if (!shown) return;
    const { row } = shown;
    const card = (): Element | null =>
      row.closest(".anwyn-sidebar-column")?.querySelector(".anwyn-sidebar-card") ?? null;
    const outside = (event: Event): void => {
      const at = event.target as Node;
      if (!row.contains(at) && !card()?.contains(at)) close();
    };
    const key = (event: KeyboardEvent): void => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault(); // the drawer under it stays
      if (card()?.contains(document.activeElement)) row.focus({ preventScroll: true });
      close();
    };
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("keydown", key, true);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("keydown", key, true);
    };
  }, [shown, close]);

  return { shown, press, rest, leave, stay, close };
}
