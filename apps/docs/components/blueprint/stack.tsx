import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Line, Sheet } from "./kit";

export function StackBlueprint(): ReactElement {
  return (
    <Sheet note="stuck near the top · each one over goes back 0.94 · no script where CSS can">
      <Line a={[24, 22]} b={[296, 22]} kind="con" i={0} />
      <Label at={[296, 15]} anchor="end" small>
        window
      </Label>
      <Frame x={78} y={46} w={164} h={60} r={9} i={1} />
      <Frame x={73} y={58} w={174} h={66} r={9} i={3} />
      <Frame x={68} y={106} w={184} h={70} r={9} kind="key" i={5} />
      <Fill d="M80 118 h62 v46 h-62 z" tone="soft" i={7} />
      <Fill d="M156 122 h58 v6 h-58 z M156 136 h82 v4 h-82 z M156 146 h70 v4 h-70 z" i={8} />
      <Arrow a={[160, 102]} b={[160, 76]} kind="key" i={9} />
      <Dim a={[68, 22]} b={[68, 46]} label="top" offset={-30} />
      <Dim a={[252, 46]} b={[252, 58]} label="step" offset={14} />
      <Dim a={[78, 46]} b={[242, 46]} label="0.94" offset={8} />
    </Sheet>
  );
}
