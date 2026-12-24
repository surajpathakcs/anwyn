import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Line, Sheet } from "./kit";

export function HeadlineBlueprint(): ReactElement {
  return (
    <Sheet note="each line behind its own edge · 90 ms apart · 900 ms">
      <Frame x={62} y={30} w={196} h={32} kind="con" i={0} />
      <Fill d="M70 38 h174 v16 h-174 z" tone="line" i={2} />
      <Frame x={62} y={72} w={196} h={32} kind="con" i={3} />
      <Fill d="M70 86 L214 93 L214 104 L70 104 z" tone="key" i={5} />
      <Line a={[62, 104]} b={[258, 104]} kind="key" i={6} />
      <Frame x={62} y={114} w={196} h={32} kind="con" i={7} />
      <Arrow a={[274, 100]} b={[274, 78]} kind="key" i={9} />
      <Line a={[70, 146]} b={[244, 160]} kind="keydash" i={10} />
      <Label at={[160, 170]} small>
        3° at the start corner
      </Label>
      <Dim a={[62, 62]} b={[62, 30]} label="mask" offset={12} />
    </Sheet>
  );
}
