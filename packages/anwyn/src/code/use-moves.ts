import { useRef, type RefObject } from "react";
import { useIsoLayoutEffect } from "../internal/ref";
import { createMoves, type Moves } from "./moves";
import type { Lines } from "./use-lines";

/** Moves the lines when the code changes, and the block's height when it folds. */
export function useMoves(
  scroller: RefObject<HTMLElement | null>,
  ghosts: RefObject<HTMLElement | null>,
  lines: Lines,
  folded: boolean,
): void {
  const moves = useRef<Moves | null>(null);
  const last = useRef(lines);

  useIsoLayoutEffect(() => {
    if (!scroller.current || !ghosts.current) return;
    const made = createMoves(scroller.current, ghosts.current);
    made.note();
    moves.current = made;
    // Another width or typeface puts the lines elsewhere.
    const watch = new ResizeObserver(made.note);
    watch.observe(scroller.current);
    return () => {
      watch.disconnect();
      moves.current = null;
    };
  }, [scroller, ghosts]);

  useIsoLayoutEffect(() => {
    moves.current?.changed(last.current === lines ? "fold" : lines.how);
    last.current = lines;
  }, [lines, folded]);
}
