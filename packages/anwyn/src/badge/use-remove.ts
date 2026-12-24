// Takes a badge away: focus first, then the fold, then the app is told.
import { useRef, type RefObject } from "react";
import { focusBack } from "../internal/focus-back";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { besides } from "./focus";
import { foldUp, type Fold } from "./fold";

/** How long the app has to take it out of the page before it opens again. */
const PATIENCE = 600;

/** What it says now, without the words that are rolling out. */
const says = (root: HTMLElement): string =>
  Array.from(root.querySelectorAll(".anwyn-badge-roll > .anwyn-badge-words"), (el) => el.textContent).join(" ");

export function useRemove(root: RefObject<HTMLSpanElement | null>, onRemove: (() => void) | undefined) {
  const latest = useLatest(onRemove);
  const fold = useRef<{ fold: Fold; text: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // A list whose keys are places reuses this badge for the next one's words. Then it's there, at once.
  useIsoLayoutEffect(() => {
    const now = fold.current;
    if (!now || !root.current || says(root.current) === now.text) return;
    clearTimeout(timer.current);
    fold.current = null;
    now.fold.open(false);
  });
  useIsoLayoutEffect(
    () => () => {
      clearTimeout(timer.current);
      fold.current?.fold.open(false);
      fold.current = null;
    },
    [],
  );

  return (pointed: boolean): void => {
    const el = root.current;
    if (!el || fold.current) return;
    const mine = { fold: foldUp(el), text: says(el) };
    fold.current = mine;
    if (el.contains(document.activeElement)) focusBack(besides(el), pointed);
    void mine.fold.done.then(() => {
      if (fold.current !== mine) return;
      latest.current?.();
      // Gone already, or in use for the next one's words.
      if (fold.current !== mine) return;
      timer.current = setTimeout(() => {
        fold.current = null;
        mine.fold.open(true);
      }, PATIENCE);
    });
  };
}
