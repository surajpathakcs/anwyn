// Starts and stops the tracking engine while the drawing shows, and positions newly rendered parts.
import { useEffect, useRef, type Dispatch, type RefObject, type SetStateAction } from "react";
import { useIsoLayoutEffect } from "../internal/ref";
import { createTracking } from "./engine";
import type { Phase } from "./phase";
import type { Plan } from "./plan";

export interface DrawingOptions {
  target: Element | null;
  visible: boolean;
  level: 0 | 1;
  units: "px" | "rem";
  note: boolean;
  name: string | undefined;
  phase: Phase;
  plan: Plan | null;
  setPlan: Dispatch<SetStateAction<Plan | null>>;
}

export interface DrawingRefs {
  anchorRef: RefObject<HTMLDivElement | null>;
  clipRef: RefObject<HTMLDivElement | null>;
  svgRef: RefObject<SVGSVGElement | null>;
}

const noop = (): void => {};

export function useDrawing({
  target,
  visible,
  level,
  units,
  note,
  name,
  phase,
  plan,
  setPlan,
}: DrawingOptions): DrawingRefs {
  const anchorRef = useRef<HTMLDivElement>(null);
  const clipRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const applyRef = useRef<() => void>(noop);

  // Tracking: measure, follow, re-measure on change. Everything is released in the cleanup.
  useEffect(() => {
    const anchor = anchorRef.current;
    if (!visible || !target || !anchor) return; // `visible` also means there is a target
    const tracking = createTracking({
      el: target,
      anchor,
      getClip: () => clipRef.current,
      getSvg: () => svgRef.current,
      level,
      units,
      note,
      name,
      onPlan: setPlan,
    });
    applyRef.current = tracking.apply;
    return () => {
      tracking.dispose();
      applyRef.current = noop;
    };
  }, [target, visible, level, units, note, name, setPlan]);

  // A newly rendered clip and svg get their position before the browser paints (no flash at 0, 0).
  useIsoLayoutEffect(() => {
    applyRef.current();
  }, [plan, phase]);

  return { anchorRef, clipRef, svgRef };
}
