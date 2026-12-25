import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Line, Ring, Sheet } from "./kit";

export function FramesBlueprint(): ReactElement {
  return (
    <Sheet note="one pixel of the device is the frame's width over 422">
      <Frame x={44} y={30} w={64} h={138} r={0} kind="con" i={0} />
      <Fill d="M50 38 h52 v34 h-52 z" i={1} />
      <Line a={[50, 82]} b={[96, 82]} kind="con" i={1} />
      <Line a={[50, 90]} b={[84, 90]} kind="con" i={1} />
      <Fill d="M50 102 h52 v26 h-52 z" i={2} />
      <Fill d="M50 134 h52 v26 h-52 z" i={2} />
      <Dim a={[44, 30]} b={[108, 30]} label="390" offset={7} i={8} />
      <Arrow a={[122, 99]} b={[172, 99]} kind="key" i={4} />
      <Label at={[147, 90]} anchor="middle" small>
        scaled
      </Label>
      <Frame x={196} y={50} w={48} h={98} r={9} i={3} />
      <Frame x={198.5} y={52.5} w={43} h={93} r={7.5} kind="con" i={4} />
      <Frame x={200} y={54} w={40} h={90} r={6} kind="key" i={5} />
      <Ring c={[220, 59]} r={1.6} i={6} />
      <Line a={[195, 78]} b={[195, 88]} i={6} />
      <Line a={[245, 80]} b={[245, 94]} i={6} />
      <Dim a={[244, 50]} b={[244, 148]} label="any size" offset={14} i={9} />
    </Sheet>
  );
}
