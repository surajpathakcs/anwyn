import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Handles, Label, Line, Sheet } from "./kit";

const row = (y: number, w: number): string => `M116 ${y + 10} h${w} v6 h${-w} z`;

export function SortableBlueprint(): ReactElement {
  return (
    <Sheet note="a row steps aside once its middle has been crossed">
      <Frame x={88} y={20} w={144} h={26} r={6} i={0} />
      <Fill d={row(20, 46)} i={1} />
      <Frame x={88} y={52} w={144} h={26} r={6} i={0} />
      <Fill d={row(52, 60)} i={1} />
      <Frame x={88} y={84} w={144} h={26} r={6} kind="con" i={2} />
      <Frame x={88} y={128} w={144} h={26} r={6} i={0} />
      <Fill d={row(128, 38)} i={1} />
      <Frame x={98} y={96} w={147} h={27} r={6} kind="key" i={4} />
      <Fill
        d="M98 102 a6 6 0 0 1 6 -6 h135 a6 6 0 0 1 6 6 v15 a6 6 0 0 1 -6 6 h-135 a6 6 0 0 1 -6 -6 z"
        tone="soft"
        i={4}
      />
      <Fill d="M126 107 h52 v6 h-52 z" tone="key" i={5} />
      <Handles x={98} y={96} w={147} h={27} />
      <Line a={[72, 65]} b={[250, 65]} kind="con" i={6} />
      <Label at={[254, 65]} small>
        middle
      </Label>
      <Arrow a={[262, 122]} b={[262, 92]} kind="key" i={7} />
      <Dim a={[88, 52]} b={[88, 84]} label="row + gap" side={-1} offset={14} />
    </Sheet>
  );
}
