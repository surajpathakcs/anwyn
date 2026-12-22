import type { ReactElement } from "react";
import { Curve, Dim, Frame, Handles, Label, Leader, Line, Ring, Sheet } from "./kit";

const surface = (x: number): number => 70 - 7 * Math.cos((x - 258) * 0.55) * Math.exp(-Math.abs(x - 258) / 22);

export function PondBlueprint(): ReactElement {
  const pts: [number, number][] = [];
  for (let x = 212; x <= 304; x += 2) pts.push([x, surface(x)]);
  const ys = surface(266);
  return (
    <Sheet note="≤ 30k cells · 60 hz · damping 0.978 · δ = ∇h × 18px">
      <Frame x={24} y={20} w={172} h={144} i={0} />
      <Handles x={24} y={20} w={172} h={144} />
      {[1, 2, 3, 4, 5, 6].map((k) => (
        <g key={k}>
          <Line a={[24 + 8 * k, 20]} b={[24 + 8 * k, 68]} kind="grid" i={1} />
          <Line a={[24, 20 + 8 * k]} b={[72, 20 + 8 * k]} kind="grid" i={1} />
        </g>
      ))}
      <Label at={[28, 74]} small>
        cell 3–6px
      </Label>
      <Curve
        kind="con"
        i={4}
        points={[
          [40, 150],
          [62, 140],
          [84, 122],
          [102, 102],
        ]}
      />
      <Ring c={[110, 92]} r={14} kind="key" i={5} />
      <Ring c={[110, 92]} r={26} kind="keydash" i={6} />
      <Ring c={[110, 92]} r={38} kind="keydash" i={7} />
      <Ring c={[110, 92]} r={50} kind="keydash" i={8} />
      <Ring c={[62, 140]} r={4} kind="keydash" i={9} />
      <Ring c={[84, 122]} r={4} kind="keydash" i={9} />
      <Leader from={[150, 30]} to={[124, 92]} label="stone" />

      <Curve points={pts} kind="key" i={10} />
      <Line a={[210, 124]} b={[306, 124]} kind="con" i={11} />
      <Label at={[306, 131]} anchor="end" small>
        image
      </Label>
      <Line a={[266, 34]} b={[266, 124]} kind="con" i={12} />
      <Line a={[266, ys]} b={[277, 124]} kind="key" i={13} />
      <Line a={[266, 34]} b={[266, ys]} kind="key" i={13} />
      <Dim a={[266, 124]} b={[277, 124]} label="δ" offset={8} side={-1} />
      <Label at={[212, 52]}>h(x, y)</Label>
    </Sheet>
  );
}
