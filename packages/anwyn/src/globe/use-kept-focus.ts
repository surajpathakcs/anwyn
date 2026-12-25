import { useRef, type FocusEvent, type RefObject } from "react";
import { focusBack } from "../internal/focus-back";
import { useIsoLayoutEffect } from "../internal/ref";

/**
 * What has the focus may go with its place, or with the choice. Then its name in the list has it, or the one that has
 * come there, or the world itself. `lists` have a child for each place, the names first.
 */
export function useKeptFocus(
  world: RefObject<HTMLElement | null>,
  ...lists: RefObject<HTMLElement | null>[]
): { onFocus(event: FocusEvent): void; onBlur(event: FocusEvent): void } {
  /** Which place has it, or -1. */
  const held = useRef(-1);
  useIsoLayoutEffect(() => {
    const active = document.activeElement;
    if (held.current < 0 || (active && active !== document.body)) return;
    const names = lists[0].current?.querySelectorAll("button") ?? [];
    const next = names[Math.min(held.current, names.length - 1)] as HTMLElement | undefined;
    focusBack(next ?? world.current?.querySelector<HTMLElement>('[role="slider"]'), false);
  });
  return {
    onFocus({ target }) {
      held.current = Math.max(
        ...lists.map(({ current }) => [...(current?.children ?? [])].findIndex((one) => one.contains(target))),
      );
    },
    onBlur({ target }) {
      // Unless what had it has gone from the page.
      if (target.isConnected) held.current = -1;
    },
  };
}
