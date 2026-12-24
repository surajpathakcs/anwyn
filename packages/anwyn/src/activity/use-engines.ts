// Starts and stops the tide, the shelf and the label, and tells them what changed.
import { useCallback, useEffect, useRef, type RefObject } from "react";
import { prefersReducedMotion, useReducedMotion } from "../internal/media";
import { useIsoLayoutEffect } from "../internal/ref";
import { useEdges } from "../internal/use-edges";
import { createLabel } from "./label";
import { createShelf, type Shelf } from "./shelf";
import { createTide, type Tide } from "./tide";

interface Parts {
  root: RefObject<HTMLDivElement | null>;
  scroller: RefObject<HTMLDivElement | null>;
  tip: RefObject<HTMLDivElement | null>;
}

/** `range` names what is shown: "" when there is nothing. */
export function useEngines({ root, scroller, tip }: Parts, range: string, weeks: number): (way: -1 | 1) => void {
  const seen = useRef(false);
  const tide = useRef<Tide | null>(null);
  const shelf = useRef<Shelf | null>(null);
  const some = range !== "";
  const still = useReducedMotion();

  useIsoLayoutEffect(() => {
    const table = scroller.current?.querySelector("table");
    if (!some || !root.current || !scroller.current || !table || !tip.current) return;
    const entrance = createTide(root.current, prefersReducedMotion(), seen);
    const window = createShelf(root.current, scroller.current);
    const label = createLabel(root.current, table, tip.current, prefersReducedMotion);
    tide.current = entrance;
    shelf.current = window;
    return () => {
      entrance.dispose();
      window.dispose();
      label.dispose();
    };
  }, [some, root, scroller, tip]);

  useIsoLayoutEffect(() => shelf.current?.reset(), [range]);
  useEffect(() => tide.current?.still(still), [still]);
  useEdges(scroller, weeks);

  return useCallback((way) => shelf.current?.page(way), []);
}
