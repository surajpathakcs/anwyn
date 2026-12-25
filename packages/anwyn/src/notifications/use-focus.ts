// Which row Tab goes to, where the keys take the focus, and where it goes when the thing it was on has gone.
import { useRef, useState, type FocusEvent, type KeyboardEvent, type RefObject } from "react";
import { focusBack } from "../internal/focus-back";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import type { Entry } from "./feed";

interface Held {
  id: string;
  /** Its place in the list, for when it has gone. */
  index: number;
}

export function useFocus(
  root: RefObject<HTMLDivElement | null>,
  scroller: RefObject<HTMLDivElement | null>,
  list: readonly Entry[],
) {
  const [at, setAt] = useState<string | null>(null);
  const held = useRef<Held | null>(null);
  const hovered = useRef<string | null>(null);
  const wanted = useRef<{ id: string; undo: boolean; ring: boolean } | null>(null);
  const latest = useLatest(list);
  const current = list.some(({ notice }) => notice.id === at) ? at : (list[0]?.notice.id ?? null);

  const rows = (): HTMLElement[] => [...(root.current?.querySelectorAll<HTMLElement>("article") ?? [])];
  const row = (id: string): HTMLElement | undefined => rows().find((el) => el.dataset.id === id);
  const ringed = (): boolean => !!document.activeElement?.matches(":focus-visible");

  /** Brings a row into the scroller's own view, and never scrolls the page for it. */
  const show = (el: HTMLElement): void => {
    const box = scroller.current;
    if (!box) return;
    const a = el.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    if (a.top < b.top + 32) box.scrollBy(0, a.top - b.top - 32);
    else if (a.bottom > b.bottom) box.scrollBy(0, Math.min(a.bottom - b.bottom, a.top - b.top - 32));
  };

  useIsoLayoutEffect(() => {
    const want = wanted.current;
    if (want) {
      const el = row(want.id);
      const target = want.undo ? el?.querySelector<HTMLElement>(".anwyn-notifications-gone button") : el;
      // Not there yet (still waiting to be let in): the next commit will do.
      if (!target) return;
      wanted.current = null;
      setAt(want.id);
      if (want.ring) target.focus({ preventScroll: true });
      else focusBack(target, true);
      return;
    }
    const was = held.current;
    const active = document.activeElement;
    if (!was || (active && active !== document.body && active.isConnected)) return;
    const near = list.at(Math.min(was.index, list.length - 1));
    const el = row(was.id) ?? (near ? row(near.notice.id) : undefined);
    const target = el ?? root.current?.querySelector<HTMLElement>('[role="feed"]');
    target?.focus({ preventScroll: true });
  });

  const go = (id: string): void => {
    wanted.current = { id, undo: false, ring: ringed() };
    setAt(id);
  };

  return {
    current,
    go,
    /** The row takes the focus if something inside it that had it is about to go. */
    keep(id: string): void {
      if (row(id)?.contains(document.activeElement)) wanted.current = { id, undo: false, ring: ringed() };
    },
    toUndo(id: string): void {
      if (row(id)?.contains(document.activeElement)) wanted.current = { id, undo: true, ring: ringed() };
    },
    over(id: string | null): void {
      hovered.current = id;
    },
    reading: (): readonly (string | null)[] => [hovered.current, held.current?.id ?? null],
    onFocus(event: FocusEvent): void {
      const id = event.target.closest<HTMLElement>("[data-id]")?.dataset.id;
      if (id === undefined) {
        held.current = null;
        return;
      }
      held.current = { id, index: latest.current.findIndex(({ notice }) => notice.id === id) };
      setAt(id);
    },
    onBlur(event: FocusEvent): void {
      const { target } = event;
      // Gone from the page, or left by the visitor? Only afterwards can it be told.
      queueMicrotask(() => {
        if (target.isConnected && !root.current?.contains(document.activeElement)) held.current = null;
      });
    },
    keys(remove: (entry: Entry) => void, read: (entry: Entry) => void) {
      return (event: KeyboardEvent): void => {
        const from = (event.target as Element).closest<HTMLElement>("article");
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
          const target = next.hasAttribute("data-removed") ? next.querySelector("button") : next;
          target?.focus({ preventScroll: true });
          show(next);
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
