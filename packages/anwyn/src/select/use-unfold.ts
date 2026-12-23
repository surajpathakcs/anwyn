// Opens the list out of the button while it's mounted, and folds it back in.
import { useEffect, type RefObject } from "react";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { whenStill } from "../internal/still";
import { dress, lay, measureFold, setFold } from "./lay";

type El = RefObject<HTMLElement | null>;

/** Lifts it above the page, dressed like the button. Call it before anything that measures the list. */
export function useTopLayer(pop: El, button: El): void {
  useIsoLayoutEffect(() => {
    const el = pop.current;
    if (!el || !button.current) return;
    dress(el, button.current);
    el.showPopover();
    return () => el.hidePopover();
  }, [pop, button]);
}

export function useUnfold(pop: El, list: El, button: El, leaving: boolean, onGone: () => void): void {
  const gone = useLatest(onGone);

  useIsoLayoutEffect(() => {
    if (!pop.current || !list.current || !button.current) return;
    const el = pop.current;
    const row = document.getElementById(button.current.getAttribute("aria-activedescendant") ?? "");
    setFold(el, "start");
    lay(el, list.current, button.current, row);
    measureFold(el, button.current);
    setFold(el, null);
  }, [pop, list, button]);

  useEffect(() => {
    const el = pop.current;
    if (!leaving || !el || !button.current) return;
    measureFold(el, button.current); // the new choice may have changed its size
    setFold(el, "leaving");
    let current = true;
    void whenStill(el).then(() => {
      if (current) gone.current();
    });
    return () => {
      current = false; // opened again on its way out
      setFold(el, null);
    };
  }, [pop, button, leaving, gone]);
}
