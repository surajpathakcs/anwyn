// The drawing's phase and plan: which phase follows from what, and the two timers between phases.
import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { nextPhase, type Phase } from "./phase";
import type { Plan } from "./plan";

const DRAW_MS = 900; // drawing → shown
const LEAVE_MS = 180; // leaving → removed

export interface Phases {
  phase: Phase;
  plan: Plan | null;
  setPlan: Dispatch<SetStateAction<Plan | null>>;
}

export function usePhase(visible: boolean, still: boolean, mode: "hover" | "always", inView: boolean): Phases {
  const [phase, setPhase] = useState<Phase>("hidden");
  const [plan, setPlan] = useState<Plan | null>(null);
  const [drawn, setDrawn] = useState(false);
  const [seen, setSeen] = useState({ visible: false, still: false });

  // The phase follows `visible` and `still`. Adjusted while rendering (not in an effect), from state only.
  if (seen.visible !== visible || seen.still !== still) {
    setSeen({ visible, still });
    const next = nextPhase(phase, visible, still, mode, drawn, inView);
    if (next !== phase) setPhase(next);
    if (next === "hidden") setPlan(null);
    if (visible && !drawn) setDrawn(true);
  }

  // The two timers of the phases: the draw-in ends, the fade-out ends.
  useEffect(() => {
    if (phase === "drawing") {
      const timer = window.setTimeout(() => setPhase("shown"), DRAW_MS);
      return () => clearTimeout(timer);
    }
    if (phase === "leaving") {
      const timer = window.setTimeout(() => {
        setPhase("hidden");
        setPlan(null);
      }, LEAVE_MS);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [phase]);

  return { phase, plan, setPlan };
}
