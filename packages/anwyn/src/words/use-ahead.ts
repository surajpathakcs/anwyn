// What the first change needs, before it's needed: the effect, and for some a rehearsal.
import { useEffect, type RefObject } from "react";
import { observeInView } from "../internal/in-view";
import { useLatest } from "../internal/ref";
import { load, rehearse } from "./engine";
import type { Places, Settings } from "./use-words";

export function useAhead(
  { root, box, now }: Places,
  { effect, mark, boardFor }: Settings,
  { near, still, busy, columns }: { near: boolean; still: boolean; busy: RefObject<boolean>; columns?: number },
): void {
  const board = useLatest(() => boardFor(columns));
  // Fetched a little before it's needed, so the first change isn't late.
  useEffect(() => {
    const el = root.current;
    if (!el || still) return;
    return observeInView(
      el,
      (inView) => {
        if (inView) load(effect).catch(() => undefined);
      },
      { rootMargin: "200px" },
    );
  }, [effect, still, root]);

  useEffect(() => {
    if (still || !near) return;
    let end = (): void => {};
    const timer = setTimeout(() => {
      if (busy.current || !box.current || !now.current) return;
      end = rehearse(effect, {
        box: box.current,
        now: now.current,
        board: board.current(),
        mark,
      });
    }, 200);
    return () => {
      clearTimeout(timer);
      end();
    };
  }, [effect, mark, near, still, busy, box, now, board]);
}
