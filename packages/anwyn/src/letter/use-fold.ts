// The fold animation: where the flaps are, the loop that moves them and the choreography it starts.
import { useEffect, useRef, useState, type RefObject } from "react";
import { createLoop, type Loop } from "../internal/loop";
import { folding, opening, type Fold } from "./fold";
import { collect, paint, unpaint, type Parts } from "./paper";

type Phase = "folded" | "opening" | "open" | "folding";

export interface FoldControls {
  /** The letter's root: give it to the element the fold is painted on. */
  rootRef: RefObject<HTMLDivElement | null>;
  /** Set it just before asking to open, to open without the show. */
  snapRef: RefObject<boolean>;
  phase: Phase;
  /** Whether the seal has broken. */
  cracked: boolean;
}

export function useFold(wantOpen: boolean, startsOpen: boolean, still: boolean): FoldControls {
  const [phase, setPhase] = useState<Phase>(startsOpen ? "open" : "folded");
  const [cracked, setCracked] = useState(startsOpen);
  const rootRef = useRef<HTMLDivElement | null>(null);

  // Where the fold is, which way it is heading, and the current run. All outlive effect re-runs (StrictMode).
  const fold = useRef<Fold>(startsOpen ? { top: 0, bottom: 0, crack: 1 } : { top: 180, bottom: 180, crack: 0 });
  const from = useRef<Fold>({ top: 180, bottom: 180, crack: 0 });
  const heading = useRef(startsOpen);
  const run = useRef<{ mode: "opening" | "folding" | null; t: number }>({ mode: null, t: 0 });
  const snapRef = useRef(false);
  const loopRef = useRef<Loop | null>(null);
  const partsRef = useRef<Parts | null>(null);

  // The loop: advances the current run, paints it, and settles into folded or open at the end.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const parts = collect(root);
    partsRef.current = parts;
    const current: Fold = { top: 0, bottom: 0, crack: 0 };
    const step = (dt: number): boolean => {
      const r = run.current;
      if (!r.mode) return false;
      r.t += dt * 1000;
      const moving = r.mode === "opening" ? opening(r.t, from.current, current) : folding(r.t, from.current, current);
      fold.current.top = current.top;
      fold.current.bottom = current.bottom;
      fold.current.crack = current.crack;
      if (moving) {
        paint(root, parts, current);
        return true;
      }
      const wasOpening = r.mode === "opening";
      r.mode = null;
      unpaint(root, parts);
      if (wasOpening) {
        fold.current = { top: 0, bottom: 0, crack: 1 };
        setCracked(true);
        setPhase("open");
      } else {
        fold.current = { top: 180, bottom: 180, crack: current.crack };
        if (current.crack > 0) setCracked(true);
        setPhase("folded");
      }
      return false;
    };
    const loop = createLoop({ step, target: root });
    loopRef.current = loop;
    if (run.current.mode) loop.wake();
    return () => {
      loop.dispose();
      loopRef.current = null;
      unpaint(root, parts);
    };
  }, []);

  // Motion: when the target changes, start the other choreography from where the fold is now.
  useEffect(() => {
    const root = rootRef.current;
    const parts = partsRef.current;
    if (still) {
      run.current.mode = null;
      fold.current = { top: 0, bottom: 0, crack: 1 };
      heading.current = true;
      if (root && parts) unpaint(root, parts);
      return;
    }
    if (heading.current === wantOpen) return;
    heading.current = wantOpen;
    const r = run.current;
    if (snapRef.current && wantOpen) {
      snapRef.current = false;
      r.mode = null;
      fold.current = { top: 0, bottom: 0, crack: 1 };
      if (root && parts) unpaint(root, parts);
      setCracked(true);
      setPhase("open");
      return;
    }
    snapRef.current = false;
    from.current = { ...fold.current };
    r.mode = wantOpen ? "opening" : "folding";
    r.t = 0;
    setPhase(wantOpen ? "opening" : "folding");
    loopRef.current?.wake();
  }, [wantOpen, still]);

  return { rootRef, snapRef, phase, cracked };
}
