import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Line, Path, Sheet } from "./kit";

export function TreeBlueprint(): ReactElement {
  return (
    <Sheet note="grid rows 0fr to 1fr · 260 ms · one level at a time">
      <Path d="M40 46 v-22 h9 l4 4 h13 v5" i={0} />
      <Path d="M44 34 h26 l-4 12 h-26 z" kind="key" i={1} />
      <Line a={[78, 34]} b={[150, 34]} i={2} />
      <Line a={[53, 52]} b={[53, 134]} kind="con" i={3} />
      <Fill d="M70 62 h146 v20 h-146 z" tone="soft" i={4} />
      <Frame x={76} y={66} w={9} h={12} i={5} />
      <Line a={[94, 72]} b={[166, 72]} i={6} />
      <Frame x={76} y={92} w={9} h={12} i={7} />
      <Line a={[94, 98]} b={[188, 98]} i={8} />
      <Frame x={76} y={118} w={9} h={12} i={9} />
      <Line a={[94, 124]} b={[148, 124]} i={10} />
      <Arrow a={[232, 54]} b={[232, 90]} kind="key" i={11} />
      <Label at={[240, 72]} small>
        slides out
      </Label>
      <Path d="M40 158 v-10 h6 l3 3 h9 v7 z" i={12} />
      <Line a={[78, 153]} b={[134, 153]} i={13} />
      <Dim a={[53, 168]} b={[76, 168]} label="" side={-1} offset={2} />
      <Label at={[82, 170]} small>
        indent
      </Label>
    </Sheet>
  );
}
