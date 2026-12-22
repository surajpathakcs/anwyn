import type { ReactElement, ReactNode, Ref } from "react";

/** One stroke that crosses the whole screen, wide enough to leave nothing uncovered. */
const SCRIBBLE =
  "M-24 34C10 20 40 0 62 -18C44 14 0 52 -22 82C20 60 82 16 128 -14C92 28 30 78 6 118C60 84 136 26 188 -14C152 32 96 82 70 122C112 94 160 58 194 36C174 70 152 96 138 124C156 116 178 100 196 84";

export interface CoverProps {
  kind: "cover" | "scribble";
  phase: "in" | "out";
  logo: ReactNode;
  ref: Ref<HTMLDivElement>;
}

/** What hides the old page while it's swapped for the new one. */
export function Cover({ kind, phase, logo, ref }: CoverProps): ReactElement {
  return (
    <div ref={ref} className="anwyn-page-cover" data-kind={kind} data-phase={phase} aria-hidden="true">
      {kind === "scribble" ? (
        <svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" focusable="false">
          <path d={SCRIBBLE} pathLength="1" />
        </svg>
      ) : (
        <div className="anwyn-page-sheet">
          <div className="anwyn-page-logo">{logo}</div>
        </div>
      )}
    </div>
  );
}
