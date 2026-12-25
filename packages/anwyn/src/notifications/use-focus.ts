// Which row Tab goes to, where the keys take the focus, and where it goes when the thing it was on has gone.
import { useRef, useState, type FocusEvent, type KeyboardEvent, type RefObject } from "react";
import { focusBack } from "../internal/focus-back";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import type { Entry } from "./feed";

interface Held {
  /** The row it's on or in; null on a button beside them. */
  id: string | null;
  /** The place in the list to go to when that has gone. Below 0: the first row in view. */
  index: number;
  /** Whether it came by a key, so that it's shown where it goes too. */
  ring: boolean;
}

/** Brings a row into the scroller's own view, and never scrolls the page for it. */
function show(box: HTMLElement | null, el: HTMLElement): void {
  if (!box) return;
  const a = el.getBoundingClientRect();
  const b = box.getBoundingClientRect();
  if (a.top < b.top + 32) box.scrollTop += a.top - b.top - 32;
  else if (a.bottom > b.bottom) box.scrollTop += Math.min(a.bottom - b.bottom, a.top - b.top - 32);
}

export function useFocus(
  root: RefObject<HTMLDivElement | null>,
  scroller: RefObject<HTMLDivElement | null>,
  list: readonly Entry[],
) {
  const [at, setAt] = useState<string | null>(null);
  const held = useRef<Held | null>(null);
  const hovered = useRef<string | null>(null);
  const latest = useLatest(list);
  const current = list.some(({ notice }) => notice.id === at) ? at : (list[0]?.notice.id ?? null);

  const rows = (): HTMLElement[] => [...(root.current?.querySelectorAll<HTMLElement>("article") ?? [])];
  const row = (id: string): HTMLElement | undefined => rows().find((el) => el.dataset.id === id);
  /** What takes the focus in a row: its undo, if it has been removed. */
  const taker = (el: HTMLElement): HTMLElement =>
    el.querySelector<HTMLElement>(".anwyn-notifications-gone button") ?? el;
  const firstInView = (): HTMLElement | undefined => {
    const top = scroller.current?.getBoundingClientRect().top ?? 0;
    return rows().find((el) => el.getBoundingClientRect().top >= top - 1);
  };

  // Only when what had the focus has just gone, or is under an undo: never from somewhere the visitor has put it.
  useIsoLayoutEffect(() => {
    const was = held.current;
    if (!was) return;
    const active = document.activeElement;
    const own = was.id === null ? undefined : row(was.id);
    const lost = !active || active === document.body || !active.isConnected;
    const covered = own !== undefined && taker(own) !== own && own.contains(active) && !taker(own).contains(active);
    if (!lost && !covered) return;
    const all = rows();
    const near = own ?? (was.index < 0 ? firstInView() : all[Math.min(was.index, all.length - 1)]);
    const target = near ? taker(near) : root.current?.querySelector<HTMLElement>('[role="feed"]');
    focusBack(target, !was.ring);
    if (near && was.id === null) show(scroller.current, near);
  });

  return {
    current,
    /** Older ones have been asked for. Their button may go, and then the first of them is next. */
    older(): void {
      if (held.current) held.current.index = latest.current.length;
    },
    over(id: string | null): void {
      hovered.current = id;
    },
    reading: (): readonly (string | null)[] => [hovered.current, held.current?.id ?? null],
    onFocus(event: FocusEvent): void {
      const { target } = event;
      const id = target.closest<HTMLElement>("[data-id]")?.dataset.id ?? null;
      const index = id === null ? -1 : latest.current.findIndex(({ notice }) => notice.id === id);
      held.current = { id, index, ring: target.matches(":focus-visible:not([data-anwyn-pointed])") };
      if (id !== null) setAt(id);
    },
    onBlur(event: FocusEvent): void {
      // At once, before the next commit could take it for lost. Unless what had it has gone from the page.
      if (event.target.isConnected) held.current = null;
    },
    keys(remove: (entry: Entry) => void, read: (entry: Entry) => void) {
      return (event: KeyboardEvent): void => {
        const from = (event.target as Element).closest<HTMLElement>("article");
        if (held.current) held.current.ring = true;
        // In a field of the app's own, the keys are for the words.
        if ((event.target as Element).closest("input, textarea, select, [contenteditable]")) return;
        if (!from || event.altKey || event.ctrlKey || event.metaKey) return;
        const all = rows();
        const index = all.indexOf(from);
        const steps: Partial<Record<string, number>> = {
          ArrowDown: index + 1,
          PageDown: index + 1,
          ArrowUp: index - 1,
          PageUp: index - 1,
          Home: 0,
          End: all.length - 1,
        };
        const step = steps[event.key];
        if (step !== undefined) {
          event.preventDefault();
          const next = all.at(Math.max(0, Math.min(all.length - 1, step)));
          if (!next) return;
          taker(next).focus({ preventScroll: true });
          show(scroller.current, next);
          return;
        }
        const entry = latest.current.find(({ notice }) => notice.id === from.dataset.id);
        if (!entry || event.target !== from) return;
        if (event.key === "Delete" || event.key === "Backspace") {
          event.preventDefault();
          if (!event.repeat) remove(entry);
        } else if (event.key === "Enter") {
          event.preventDefault();
          read(entry);
          from.querySelector<HTMLElement>(".anwyn-notifications-title a")?.click();
        }
      };
    },
  };
}
