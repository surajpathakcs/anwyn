import type { ReactElement } from "react";
import { Curve, Dim, Fill, Frame, Label, Line, Ring, Sheet } from "./kit";

// Left edge and size of each tile: a raised cosine round the third.
const tiles = [
  [30, 26],
  [60, 36],
  [100, 46],
  [150, 36],
  [190, 26],
  [220, 26],
] as const;
const swell = Array.from({ length: 41 }, (_, i) => {
  const d = (i - 20) / 20;
  return [123 + d * 82, 92 - ((1 + Math.cos(Math.PI * d)) / 2) * 42] as const;
});

export function DockBlueprint(): ReactElement {
  return (
    <Sheet note="size by distance from where each rests · raised cosine · reach 2.5 icons">
      <Frame x={22} y={118} w={232} h={38} r={12} i={0} />
      {tiles.map(([x, s], i) => (
        <Frame key={x} x={x} y={150 - s} w={s} h={s} r={s * 0.24} kind={i === 2 ? "key" : "obj"} i={2 + i} />
      ))}
      <Curve points={swell} kind="keydash" i={9} />
      <Line a={[123, 44]} b={[123, 160]} kind="con" i={10} />
      <Frame x={106} y={72} w={34} h={14} r={7} i={11} />
      <Fill d="M113 77 h20 v4 h-20 z" tone="line" i={12} />
      <Ring c={[73, 153]} r={1.4} i={13} />
      <Dim a={[254, 104]} b={[254, 150]} label="1.7" offset={14} />
      <Label at={[123, 36]} anchor="middle" small>
        mouse
      </Label>
    </Sheet>
  );
}
