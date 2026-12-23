import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Leader, Line, Path, Ring, Sheet } from "./kit";

export function CompareBlueprint(): ReactElement {
  return (
    <Sheet note="one variable cuts the upper picture · thrown, it glides">
      <Frame x={60} y={32} w={200} h={120} r={10} i={0} />
      <Path d="M60 128 L96 92 L122 116 L158 74" i={3} />
      <Path d="M158 74 L204 120 L226 100 L260 132" kind="con" i={5} />
      <Fill d="M70 32 H158 V152 H70 Q60 152 60 142 V42 Q60 32 70 32 Z" tone="soft" i={6} />
      <Line a={[158, 24]} b={[158, 160]} kind="key" i={8} />
      <Ring c={[158, 92]} r={14} kind="key" i={10} />
      <Path d="M154 87 L149 92 L154 97 M162 87 L167 92 L162 97" kind="key" i={11} />
      <Arrow a={[176, 58]} b={[214, 58]} kind="key" i={13} />
      <Label at={[72, 46]} small>
        before
      </Label>
      <Label at={[248, 46]} anchor="end" small>
        after
      </Label>
      <Leader from={[278, 92]} to={[173, 92]} label="44" />
      <Dim a={[60, 152]} b={[158, 152]} label="value" offset={14} side={-1} />
    </Sheet>
  );
}
