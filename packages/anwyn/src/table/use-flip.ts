// Moves rows from where they were drawn to where they now lie.
import { useRef, type RefObject } from "react";
import { prefersReducedMotion } from "../internal/media";
import { useIsoLayoutEffect } from "../internal/ref";

const FLIP = "anwyn-table-flip";
const MOST = 40;

const rowsIn = (body: HTMLElement): HTMLElement[] => Array.from(body.querySelectorAll<HTMLElement>("tr[data-key]"));

/** Each row's drawn place, from the top of the body, so a scrolled page changes nothing. */
const drawn = (body: HTMLElement): Map<string, number> => {
  const top = body.getBoundingClientRect().top;
  return new Map(rowsIn(body).map((row) => [row.dataset.key ?? "", row.getBoundingClientRect().top - top]));
};

function play(body: HTMLElement, before: ReadonlyMap<string, number>): void {
  if (prefersReducedMotion()) return;
  const rows = rowsIn(body);
  // All stopped before any is read, so each is read where it lies.
  for (const row of rows) {
    if (!("getAnimations" in row)) continue; // jsdom
    for (const animation of row.getAnimations()) if (animation.id === FLIP) animation.cancel();
  }
  const top = body.getBoundingClientRect().top;
  let moved = 0;
  for (const row of rows) {
    const from = before.get(row.dataset.key ?? "");
    if (from === undefined || moved === MOST || typeof row.animate !== "function") continue;
    const rect = row.getBoundingClientRect();
    const by = from - (rect.top - top);
    const seen = [rect.top, rect.top + by].some((at) => at < window.innerHeight && at + rect.height > 0);
    if (!seen || Math.abs(by) < 0.5) continue;
    moved++;
    row.animate(
      { translate: [`0px ${by}px`, "0px 0px"] },
      { id: FLIP, duration: 420, easing: "cubic-bezier(0.2, 0.9, 0.2, 1)" },
    );
  }
}

/** Call what it returns just before changing the order, so a move can be turned round halfway. */
export function useFlip(body: RefObject<HTMLElement | null>, order: string): () => void {
  const before = useRef<ReadonlyMap<string, number> | null>(null);

  useIsoLayoutEffect(() => {
    const el = body.current;
    if (!el) return;
    if (before.current) play(el, before.current);
    before.current = drawn(el);
  }, [body, order]);

  return () => {
    if (body.current) before.current = drawn(body.current);
  };
}
