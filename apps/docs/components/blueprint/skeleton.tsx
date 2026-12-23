import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Handles, Label, Line, Ring, Sheet } from "./kit";

export function SkeletonBlueprint(): ReactElement {
  return (
    <Sheet note="a bar for each line · 0.62 of its letters · 420 ms, top first">
      <Frame x={22} y={30} w={120} h={124} r={10} i={0} />
      <Ring c={[46, 56]} r={12} kind="con" i={2} />
      <Fill d="M66 48 h52 v6 h-52 z M66 60 h34 v5 h-34 z" i={3} />
      <Fill d="M34 84 h94 v6 h-94 z M34 98 h70 v6 h-70 z" tone="key" i={5} />
      <Handles x={34} y={84} w={94} h={6} />
      <Frame x={34} y={122} w={44} h={18} r={9} kind="con" i={6} />
      <Arrow a={[150, 92]} b={[172, 92]} kind="key" i={9} />
      <Frame x={180} y={30} w={120} h={124} r={10} i={0} />
      <Ring c={[204, 56]} r={12} i={10} />
      <Line a={[224, 51]} b={[276, 51]} i={11} />
      <Line a={[224, 62]} b={[258, 62]} i={12} />
      <Line a={[192, 87]} b={[286, 87]} kind="key" i={13} />
      <Line a={[192, 101]} b={[262, 101]} kind="key" i={14} />
      <Frame x={192} y={122} w={44} h={18} r={9} i={15} />
      <Dim a={[34, 104]} b={[104, 104]} label="its own width" offset={8} />
      <Label at={[22, 22]} small>
        waiting
      </Label>
      <Label at={[180, 22]} small>
        here
      </Label>
    </Sheet>
  );
}
