import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Line, Sheet } from "./kit";

export function FieldsBlueprint(): ReactElement {
  return (
    <Sheet note="as tall as its words · one step for each 8 px">
      <Frame x={24} y={28} w={130} h={78} r={9} i={0} />
      <Fill d="M36 40 h40 v4 h-40 z M36 54 h100 v6 h-100 z M36 68 h86 v6 h-86 z M36 82 h54 v6 h-54 z" i={2} />
      <Frame x={24} y={28} w={130} h={98} r={9} kind="con" i={4} />
      <Dim a={[154, 106]} b={[154, 126]} label="grows" offset={12} />
      <Frame x={176} y={56} w={120} h={40} r={9} i={3} />
      <Line a={[190, 76]} b={[200, 76]} kind="key" i={6} />
      <Line a={[272, 76]} b={[282, 76]} kind="key" i={6} />
      <Line a={[277, 71]} b={[277, 81]} kind="key" i={6} />
      <Fill d="M230 72 h12 v12 h-12 z" tone="line" i={7} />
      <Arrow a={[236, 112]} b={[278, 112]} kind="key" i={9} />
      <Arrow a={[236, 112]} b={[194, 112]} kind="key" i={9} />
      <Label at={[236, 128]} anchor="middle" small>
        drag
      </Label>
    </Sheet>
  );
}
