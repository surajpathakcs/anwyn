import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Ring, Sheet } from "./kit";

export function ChoiceBlueprint(): ReactElement {
  return (
    <Sheet note="leading side 200 ms · trailing side 340 ms">
      <Frame x={70} y={55} w={176} h={80} r={40} i={0} />
      <Frame x={80} y={65} w={60} h={60} r={30} kind="con" i={3} />
      <Frame x={176} y={65} w={60} h={60} r={30} kind="con" i={4} />
      <Frame x={112} y={65} w={96} h={60} r={30} kind="key" i={6} />
      <Ring c={[142, 95]} r={2} kind="key" i={8} />
      <Arrow a={[160, 95]} b={[198, 95]} kind="key" i={9} />
      <Fill d="M80 95 a30 30 0 0 1 32 -29 v58 a30 30 0 0 1 -32 -29 z" tone="soft" i={5} />
      <Dim a={[70, 55]} b={[246, 55]} label="2.75 em" offset={14} />
      <Label at={[112, 154]} small>
        stretched while it travels
      </Label>
    </Sheet>
  );
}
