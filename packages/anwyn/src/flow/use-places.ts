import { useEffect, useMemo, useRef, useState } from "react";
import { layout, type Point, type Size } from "./layout";
import type { Box } from "./line";
import type { FlowLine, FlowStep } from "./types";

/** Before it has been measured: what a step with two lines of words takes. */
const GUESS: Size = { width: 208, height: 64 };

interface Own extends Point {
  /** The place the step was given when it was moved. A new one from outside wins. */
  given: string;
}
const givenOf = ({ x, y }: FlowStep): string => `${String(x)} ${String(y)}`;

/** Where every step is and how large: as given, as moved by hand, or as the layout has it. */
export function usePlaces(steps: readonly FlowStep[], lines: readonly FlowLine[], direction: "right" | "down") {
  const [sizes, setSizes] = useState<ReadonlyMap<string, Size>>(new Map());
  const [own, setOwn] = useState<ReadonlyMap<string, Own>>(new Map());

  const shape = JSON.stringify([steps.map(({ id }) => id), lines.map(({ from, to }) => [from, to])]);
  const laid = useMemo(() => {
    const [ids, pairs] = JSON.parse(shape) as [string[], [string, string][]];
    const joints = pairs.map(([from, to]) => ({ from, to }));
    return layout(ids, joints, (id) => sizes.get(id) ?? GUESS, direction);
  }, [shape, sizes, direction]);

  const boxes = new Map<string, Box>();
  for (const step of steps) {
    const mine = own.get(step.id);
    const given = step.x !== undefined && step.y !== undefined ? { x: step.x, y: step.y } : laid.get(step.id);
    const { x, y } = mine?.given === givenOf(step) ? mine : (given ?? { x: 0, y: 0 });
    boxes.set(step.id, { x, y, ...(sizes.get(step.id) ?? GUESS) });
  }

  const watcher = useRef<ResizeObserver | null>(null);
  const [observed] = useState(() => new Map<Element, string>());
  useEffect(() => {
    const seen = new ResizeObserver((entries) => {
      setSizes((old) => {
        const next = new Map(old);
        let changed = false;
        for (const { target } of entries) {
          const id = observed.get(target);
          const { offsetWidth: width, offsetHeight: height } = target as HTMLElement;
          const was = id === undefined ? undefined : old.get(id);
          if (id === undefined || !width || (was?.width === width && was.height === height)) continue;
          next.set(id, { width, height });
          changed = true;
        }
        return changed ? next : old;
      });
    });
    watcher.current = seen;
    for (const el of observed.keys()) seen.observe(el);
    return () => {
      seen.disconnect();
      watcher.current = null;
    };
  }, [observed]);

  const [measure] = useState(() => (id: string, el: HTMLElement) => {
    observed.set(el, id);
    watcher.current?.observe(el);
    return () => {
      observed.delete(el);
      watcher.current?.unobserve(el);
    };
  });

  return {
    boxes,
    measure,
    move: (id: string, { x, y }: Point) => {
      const step = steps.find((each) => each.id === id);
      if (step) setOwn((old) => new Map(old).set(id, { x, y, given: givenOf(step) }));
    },
  };
}
