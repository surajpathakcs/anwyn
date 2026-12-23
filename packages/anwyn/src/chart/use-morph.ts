import { useEffect, useRef, useState } from "react";
import { createLoop, type Loop } from "../internal/loop";
import { resample } from "./scale";

type Shape = readonly (readonly number[])[];

/** Follows `target` from wherever it is now, so a change in the middle of a change carries on smoothly. */
export function useMorph(target: Shape): Shape {
  const [shown, setShown] = useState(target);
  const now = useRef(target);
  const goal = useRef(target);
  const loop = useRef<Loop | null>(null);
  const wanted = JSON.stringify(target);

  useEffect(() => {
    goal.current = JSON.parse(wanted) as Shape;
    const still = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    now.current = goal.current.map((to, s) => {
      const from = now.current.at(s);
      if (still) return to;
      if (!from) return to.map(() => 0);
      return from.length === to.length ? from : resample(from, to.length);
    });
    loop.current ??= createLoop({
      step: (dt) => {
        const ease = 1 - Math.exp(-dt * 11);
        let moving = false;
        now.current = goal.current.map((to, s) =>
          to.map((end, n) => {
            const at = now.current[s]?.[n] ?? end;
            if (Math.abs(end - at) < 0.001) return end;
            moving = true;
            return at + (end - at) * ease;
          }),
        );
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

  // Until the first frame after a change, what's kept may not fit the new data.
  const fits = shown.length === target.length && shown.every((s, n) => s.length === target[n]?.length);
  return fits ? shown : target;
}
