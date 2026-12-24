import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Leader, Line, Ring, Sheet } from "./kit";

export function BadgeBlueprint(): ReactElement {
  return (
    <Sheet note="out in 200 ms, in after 40 · the width goes along · 420 ms">
      <Line a={[24, 113]} b={[296, 113]} kind="dim" i={0} />
      <Fill d="M24 100 h44 v13 h-44 z M210 100 h64 v13 h-64 z" i={1} />
      <Frame x={82} y={82} w={112} h={48} r={24} i={2} />
      <Ring c={[104, 106]} r={4.5} i={3} />
      <Frame x={118} y={72} w={42} h={16} r={2} kind="con" i={5} />
      <Label at={[139, 80.5]} anchor="middle" small>
        Held
      </Label>
      <Frame x={118} y={106} w={66} h={16} r={2} kind="key" i={6} />
      <Label at={[151, 114.5]} anchor="middle" small>
        Confirmed
      </Label>
      <Arrow a={[172, 98]} b={[172, 76]} kind="key" i={8} />
      <Dim a={[82, 82]} b={[194, 82]} label="its width now" offset={30} />
      <Arrow a={[198, 92]} b={[214, 92]} kind="key" i={9} />
      <Leader from={[40, 148]} to={[52, 113]} label="the line it stands on" i={10} />
    </Sheet>
  );
}
