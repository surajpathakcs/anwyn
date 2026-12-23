import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Handles, Label, Line, Sheet } from "./kit";

const ROWS = [34, 58, 82, 106, 130];

export function SelectBlueprint(): ReactElement {
  return (
    <Sheet note="chosen row on the button · cut to it, then uncovered · 260 ms">
      <Frame x={84} y={26} w={152} h={128} r={10} i={0} />
      {ROWS.map((y, i) => (
        <Fill key={y} d={`M98 ${y + 4} h${[44, 58, 50, 38, 54][i]} v5 h-${[44, 58, 50, 38, 54][i]} z`} i={2 + i} />
      ))}
      <Frame x={84} y={72} w={152} h={26} r={9} kind="key" i={8} />
      <Fill d="M98 86 h50 v5 h-50 z" tone="key" i={9} />
      <Handles x={84} y={72} w={152} h={26} />
      <Line a={[60, 85]} b={[260, 85]} kind="con" i={10} />
      <Arrow a={[160, 70]} b={[160, 32]} kind="key" i={12} />
      <Arrow a={[160, 100]} b={[160, 148]} kind="key" i={12} />
      <Dim a={[236, 72]} b={[236, 98]} label="button" offset={14} />
      <Dim a={[84, 154]} b={[84, 26]} label="list" offset={14} />
      <Label at={[266, 85]} small>
        one line
      </Label>
    </Sheet>
  );
}
