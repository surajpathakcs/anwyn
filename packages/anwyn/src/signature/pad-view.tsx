// The pad's picture: finished strokes, the one in hand, and any on their way out.

import { memo, useRef, type ReactElement } from "react";
import type { Stroke } from "./drawing";
import { PAD } from "./pad";
import { usePad } from "./use-pad";

/** A finished stroke, which is never drawn again. */
const Done = memo(function Done({ d }: { d: string }) {
  return <path d={d} />;
});

interface PadViewProps {
  name: string;
  strokes: readonly Stroke[];
  leaving: readonly Stroke[];
  weight: number;
  disabled: boolean;
  done: (stroke: Stroke) => void;
}

export function PadView({ name, strokes, leaving, weight, disabled, done }: PadViewProps): ReactElement {
  const surface = useRef<SVGSVGElement>(null);
  const live = useRef<SVGPathElement>(null);
  usePad(surface, live, { weight, disabled, done });

  return (
    <svg
      ref={surface}
      className="anwyn-signature-pad"
      viewBox={`0 0 ${PAD.width} ${PAD.height}`}
      role="img"
      aria-label={name}
    >
      {strokes.map((stroke, i) => (
        <Done key={i} d={stroke.d} />
      ))}
      <path ref={live} />
      {leaving.map((stroke, i) => (
        <path key={i} className="anwyn-signature-leaving" d={stroke.line} strokeWidth={stroke.width} pathLength={1} />
      ))}
    </svg>
  );
}
