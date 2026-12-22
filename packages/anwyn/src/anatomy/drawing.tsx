import type { CSSProperties, ReactElement } from "react";
import type { Plan, PlanLabel, Shape, ShapeKind } from "./plan";

const CLASS: Record<ShapeKind, string> = {
  box: "anwyn-an-box anwyn-an-draw",
  "pad-fill": "anwyn-an-pad-fill anwyn-an-fade",
  "pad-edge": "anwyn-an-pad-edge anwyn-an-fade",
  part: "anwyn-an-part anwyn-an-fade",
  gap: "anwyn-an-gap anwyn-an-fade",
  marked: "anwyn-an-marked anwyn-an-fade",
  dim: "anwyn-an-dim anwyn-an-draw",
  handle: "anwyn-an-handle anwyn-an-fade",
};

const order = (i: number): CSSProperties => ({ "--anwyn-an-i": i }) as CSSProperties;

function Path({ shape, hatchId }: { shape: Shape; hatchId: string }): ReactElement {
  const solid = shape.kind === "box" || shape.kind === "dim";
  return (
    <path
      className={CLASS[shape.kind]}
      d={shape.d}
      pathLength={solid ? 1 : undefined}
      // The stylesheet sets fill: none on every path, which beats a fill attribute; the inline style wins over it.
      style={shape.kind === "gap" ? { ...order(shape.i), fill: `url(#${hatchId})` } : order(shape.i)}
    />
  );
}

function Label({ label }: { label: PlanLabel }): ReactElement {
  return (
    <g
      className="anwyn-an-label anwyn-an-fade"
      style={order(label.i)}
      transform={label.rotate ? `rotate(90 ${label.x} ${label.y})` : undefined}
    >
      <rect
        className="anwyn-an-chip"
        x={label.x - label.cw / 2}
        y={label.y - label.ch / 2}
        width={label.cw}
        height={label.ch}
        rx={2}
      />
      <text className="anwyn-an-text" x={label.x} y={label.y}>
        {label.text}
      </text>
    </g>
  );
}

/** The inside of the drawing's svg: a plan as paths and labels. No hooks, no DOM reads. */
export function Drawing({ plan, hatchId }: { plan: Plan; hatchId: string }): ReactElement {
  return (
    <>
      <defs>
        <pattern id={hatchId} width={4} height={4} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          {/* In the middle of the tile: on its edge the tile would cut the stroke to half its width. */}
          <line x1={2} y1={0} x2={2} y2={4} className="anwyn-an-hatch-line" />
        </pattern>
      </defs>
      {plan.shapes.map((s) => (
        <Path key={s.key} shape={s} hatchId={hatchId} />
      ))}
      {plan.labels.map((l) => (
        <Label key={l.key} label={l} />
      ))}
    </>
  );
}
