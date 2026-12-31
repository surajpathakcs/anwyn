import { useEffect, useRef, useState } from "react";
import { createLoop, type Loop } from "../internal/loop";
import { prefersReducedMotion } from "../internal/media";

export interface Share {
  id: string;
  share: number;
}

/** Follows the shares from wherever they are now, each part by its id. */
export function useShares(target: readonly Share[]): readonly Share[] {
  const [shown, setShown] = useState(target);
  const now = useRef(target);
  const goal = useRef(target);
  const loop = useRef<Loop | null>(null);
  const wanted = JSON.stringify(target);

  useEffect(() => {
    const next = JSON.parse(wanted) as Share[];
    goal.current = next;
    const were = new Map(now.current.map(({ id, share }) => [id, share]));
    now.current = prefersReducedMotion() ? next : next.map(({ id }) => ({ id, share: were.get(id) ?? 0 }));
    loop.current ??= createLoop({
      step: (dt) => {
        const ease = 1 - Math.exp(-dt * 10);
        let moving = false;
        now.current = goal.current.map(({ id, share }, i) => {
          const at = now.current[i]?.share ?? share;
          if (Math.abs(share - at) < 0.0005) return { id, share };
          moving = true;
          return { id, share: at + (share - at) * ease };
        });
        setShown(now.current);
        return moving;
      },
    });
    loop.current.wake();
  }, [wanted]);

  useEffect(
    () => () => {
      loop.current?.dispose();
      loop.current = null;
    },
    [],
  );

  // Until the first frame after a change, what's kept may be of other parts.
  return shown.length === target.length && shown.every(({ id }, i) => id === target[i].id) ? shown : target;
}
