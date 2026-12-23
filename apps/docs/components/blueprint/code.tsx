import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Line, Sheet } from "./kit";

const run = (x: number, y: number, w: number): string => `M${x} ${y} h${w} v5 h${-w} z`;

export function CodeBlueprint(): ReactElement {
  return (
    <Sheet note="420 ms for the lines that stayed, 60 ms later the new ones">
      <Frame x={40} y={34} w={240} h={130} r={10} i={0} />
      <Line a={[40, 56]} b={[280, 56]} kind="grid" i={0} />
      <Fill d={run(54, 43, 44)} i={1} />
      <Frame x={260} y={40} w={9} h={11} r={2} kind="con" i={1} />
      <Fill d={run(54, 68, 92)} i={2} />
      <Fill d={run(66, 84, 70)} tone="key" i={5} />
      <Fill d={run(66, 100, 104)} tone="key" i={5} />
      <Frame x={54} y={80} w={122} h={13} r={2} kind="con" i={3} />
      <Frame x={54} y={96} w={122} h={13} r={2} kind="con" i={3} />
      <Fill d={run(54, 116, 82)} i={4} />
      <Fill d={run(54, 132, 58)} i={4} />
      <Fill d={run(54, 148, 24)} i={4} />
      <Arrow a={[196, 86]} b={[196, 118]} kind="key" i={6} />
      <Label at={[204, 104]} small>
        two lines down
      </Label>
      <Dim a={[280, 80]} b={[280, 109]} label="new" side={1} offset={14} />
    </Sheet>
  );
}
