// Pure: the phases of the drawing. No React, no DOM.

export type Phase = "hidden" | "drawing" | "shown" | "leaving" | "still";

/** The phase after `visible` or `still` changed. */
export function nextPhase(
  p: Phase,
  visible: boolean,
  still: boolean,
  mode: "hover" | "always",
  drawn: boolean,
  inView: boolean,
): Phase {
  if (visible) {
    if (still) return "still";
    // Hover mode draws itself in on every show; "always" draws in the first time, then just reappears.
    if (p === "shown" || p === "leaving" || p === "still" || (mode === "always" && drawn)) return "shown";
    return "drawing";
  }
  if (p === "hidden") return "hidden";
  return still || !inView ? "hidden" : "leaving"; // reduced motion, or it left the screen: no fade
}
