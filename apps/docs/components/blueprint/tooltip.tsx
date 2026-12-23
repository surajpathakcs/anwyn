import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Path, Sheet } from "./kit";

export function TooltipBlueprint(): ReactElement {
  return (
    <Sheet note="one pill · moves and reshapes · 260 ms">
      <Frame x={56} y={56} w={60} h={28} r={8} kind="con" i={0} />
      <Path d="M81 84 L86 89 L91 84" kind="con" i={1} />
      <Frame x={168} y={56} w={110} h={28} r={8} kind="key" i={4} />
      <Path d="M218 84 L223 89 L228 84" kind="key" i={5} />
      <Fill d="M70 68 h32 v4 h-32 z" i={2} />
      <Fill d="M180 68 h56 v4 h-56 z" tone="key" i={6} />
      <Frame x={246} y={62} w={11} h={16} r={3} i={7} />
      <Frame x={261} y={62} w={11} h={16} r={3} i={7} />
      <Arrow a={[122, 70]} b={[160, 70]} kind="key" i={8} />
      <Frame x={70} y={98} w={32} h={32} r={8} i={9} />
      <Frame x={207} y={98} w={32} h={32} r={8} i={10} />
      <Dim a={[239, 98]} b={[239, 89]} label="8" offset={12} side={-1} />
      <Dim a={[168, 56]} b={[278, 56]} label="fits its words" offset={14} />
      <Label at={[86, 146]} anchor="middle" small>
        450 ms
      </Label>
      <Label at={[223, 146]} anchor="middle" small>
        at once
      </Label>
    </Sheet>
  );
}
