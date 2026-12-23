import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Handles, Label, Line, Ring, Sheet } from "./kit";

export function CropBlueprint(): ReactElement {
  return (
    <Sheet note="it always covers the frame · past an edge it follows at a third">
      <Frame x={44} y={30} w={232} h={124} r={4} kind="con" i={0} />
      <Fill d="M44 154 l70 -62 l44 34 l40 -30 l78 58 z" i={2} />
      <Frame x={112} y={44} w={96} h={96} kind="dim" i={4} />
      <Ring c={[160, 92]} r={48} kind="key" i={6} />
      <Handles x={112} y={44} w={96} h={96} />
      <Line a={[144, 44]} b={[144, 140]} kind="dim" i={8} />
      <Line a={[176, 44]} b={[176, 140]} kind="dim" i={8} />
      <Arrow a={[214, 92]} b={[252, 92]} kind="key" i={10} />
      <Dim a={[112, 140]} b={[208, 140]} label="frame" offset={-22} />
      <Label at={[52, 46]} small>
        left out
      </Label>
    </Sheet>
  );
}
