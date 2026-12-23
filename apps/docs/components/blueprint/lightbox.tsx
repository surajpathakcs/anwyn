import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Handles, Label, Line, Sheet } from "./kit";

export function LightboxBlueprint(): ReactElement {
  return (
    <Sheet note="one picture · the crop opens as it grows · 520 ms">
      {[0, 1, 2].map((row) => (
        <Frame key={row} x={24} y={30 + row * 46} w={34} h={42} r={4} kind="con" i={row} />
      ))}
      <Frame x={62} y={76} w={34} h={42} r={4} kind="key" i={3} />
      <Frame x={62} y={30} w={34} h={42} r={4} kind="con" i={1} />
      <Frame x={62} y={122} w={34} h={42} r={4} kind="con" i={2} />
      <Frame x={164} y={24} w={110} h={134} i={5} />
      <Fill d="M194 164 h50 v4 h-50 z" i={7} />
      <Handles x={164} y={24} w={110} h={134} />
      <Line a={[96, 76]} b={[164, 24]} kind="keydash" i={8} />
      <Line a={[96, 118]} b={[164, 158]} kind="keydash" i={8} />
      <Arrow a={[108, 97]} b={[150, 93]} kind="key" i={9} />
      <Dim a={[274, 24]} b={[274, 158]} label="window" offset={12} />
      <Label at={[79, 172]} anchor="middle" small>
        crop
      </Label>
    </Sheet>
  );
}
