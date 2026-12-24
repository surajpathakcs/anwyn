// Which step is wanted and which is on show: entering, finding, and skipping what isn't there.
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { warnOnce } from "../internal/dev";
import { clamp } from "../internal/math";
import { prefersReducedMotion } from "../internal/media";
import { useLatest } from "../internal/ref";
import { crossOver } from "./cross";
import { bringIntoSight, findTarget } from "./find";
import type { TourProps } from "./types";

export interface Shown {
  at: number;
  target: Element | null;
}

type Walked = Pick<TourProps, "steps" | "open" | "step" | "defaultStep" | "onStepChange" | "onOpenChange">;

export function useWalk(
  { steps, open, step, defaultStep = 0, onStepChange, onOpenChange }: Walked,
  card: RefObject<HTMLElement | null>,
  body: RefObject<HTMLElement | null>,
) {
  const [own, setOwn] = useState(defaultStep);
  const index = clamp(Math.round(step ?? own) || 0, 0, Math.max(0, steps.length - 1));
  const [shown, setShown] = useState<Shown | null>(null);
  const direction = useRef(1);
  const ease = useRef<(() => void) | null>(null);
  const latest = useLatest({ steps, onStepChange, onOpenChange });

  const go = useRef((to: number): void => {
    const { steps, onStepChange, onOpenChange } = latest.current;
    if (to >= steps.length) onOpenChange(false, "done");
    else if (to >= 0) {
      setOwn(to);
      onStepChange?.(to);
    }
  });

  const count = steps.length;
  useEffect(() => {
    if (!open || !count) return;
    const abort = new AbortController();
    // Asked afresh after every wait.
    const over = (): boolean => abort.signal.aborted;
    const enter = async (): Promise<void> => {
      // StrictMode's first run is over before this goes on, so onEnter is called once.
      await Promise.resolve();
      const wanted = latest.current.steps.at(index);
      if (over() || !wanted) return;
      try {
        await wanted.onEnter?.();
      } catch (error) {
        warnOnce(`tour-enter-${wanted.title}`, `Tour: onEnter of "${wanted.title}" failed: ${String(error)}`);
      }
      const target = wanted.target === undefined ? null : await findTarget(wanted.target, abort.signal);
      if (over()) return;
      if (wanted.target !== undefined && !target) {
        warnOnce(`tour-missing-${wanted.title}`, `Tour: skipped "${wanted.title}", its target isn't on the page.`);
        // On in the direction of travel; back past the start turns round.
        if (index + direction.current < 0) direction.current = 1;
        go.current(index + direction.current);
        return;
      }
      const still = prefersReducedMotion();
      if (target) bringIntoSight(target, still);
      if (card.current && body.current) ease.current = crossOver(card.current, body.current, still);
      setShown({ at: index, target });
    };
    void enter();
    return () => abort.abort();
  }, [open, index, count, latest, card, body]);

  return {
    index,
    shown: shown && shown.at < count ? shown : null,
    /** Once the new words are in the card. */
    cross: useCallback(() => {
      ease.current?.();
      ease.current = null;
    }, []),
    move: (by: 1 | -1): void => {
      direction.current = by;
      go.current(index + by);
    },
  };
}
