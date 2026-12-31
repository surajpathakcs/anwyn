// Which step is showing, and the movement between them.
import { useRef, useState, type RefObject } from "react";
import { useIsoLayoutEffect } from "../internal/ref";
import { arrive, glide } from "./motion";

export interface Steps {
  at: number;
  /** True too when there are no steps. */
  last: boolean;
  /** `focus` false when something else is about to take it. */
  go: (index: number, focus?: boolean) => void;
}

export function useSteps(form: RefObject<HTMLFormElement | null>, total: number): Steps {
  const [chosen, setChosen] = useState(0);
  const at = Math.max(0, Math.min(chosen, total - 1));
  const move = useRef<{ height: number; way: 1 | -1; focus: boolean } | null>(null);
  const box = (): HTMLElement | null => form.current?.querySelector<HTMLElement>(".anwyn-form-steps") ?? null;

  useIsoLayoutEffect(() => {
    const how = move.current;
    const holder = box();
    move.current = null;
    const step = holder?.querySelectorAll<HTMLElement>(":scope > [data-anwyn-form-step]")[at];
    if (!how || !holder || !step) return;
    glide(holder, "height", how.height, 360);
    arrive(step, how.way);
    if (!how.focus) return;
    step.focus({ preventScroll: true });
    if (step.getBoundingClientRect().top < 0 && "scrollIntoView" in step) step.scrollIntoView({ block: "start" });
  }, [at]);

  return {
    at,
    last: at >= total - 1,
    go(index, focus = true) {
      if (index === at || index < 0 || index >= total) return;
      move.current = { height: box()?.getBoundingClientRect().height ?? 0, way: index > at ? 1 : -1, focus };
      setChosen(index);
    },
  };
}
