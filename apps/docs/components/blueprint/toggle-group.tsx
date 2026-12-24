import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Line, Path, Sheet } from "./kit";

export function ToggleGroupBlueprint(): ReactElement {
  return (
    <Sheet note="leading side 240 ms · trailing side 460 ms">
      <Frame x={40} y={38} w={240} h={46} r={12} i={0} />
      <Frame x={44} y={42} w={78} h={38} r={9} kind="con" i={3} />
      <Frame x={198} y={42} w={78} h={38} r={9} kind="con" i={4} />
      <Fill
        d="M89 42 h142 a9 9 0 0 1 9 9 v20 a9 9 0 0 1 -9 9 h-142 a9 9 0 0 1 -9 -9 v-20 a9 9 0 0 1 9 -9 z"
        tone="soft"
        i={5}
      />
      <Frame x={80} y={42} w={160} h={38} r={9} kind="key" i={6} />
      <Arrow a={[132, 61]} b={[188, 61]} kind="key" i={8} />
      <Dim a={[80, 38]} b={[240, 38]} label="stretched on its way" offset={13} />

      <Frame x={40} y={112} w={240} h={46} r={12} i={1} />
      <Fill d="M53 116 h145 v38 h-145 a9 9 0 0 1 -9 -9 v-20 a9 9 0 0 1 9 -9 z" tone="soft" i={9} />
      <Path d="M198 116 H53 a9 9 0 0 0 -9 9 v20 a9 9 0 0 0 9 9 H198" kind="key" i={10} />
      <Line a={[122, 118]} b={[122, 152]} kind="con" i={11} />
      <Arrow a={[146, 135]} b={[186, 135]} kind="key" i={12} />
      <Label at={[83, 135]} anchor="middle" small>
        on
      </Label>
      <Label at={[238, 135]} anchor="middle" small>
        joining
      </Label>
    </Sheet>
  );
}
