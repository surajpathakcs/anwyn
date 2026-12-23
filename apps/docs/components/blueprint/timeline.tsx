import type { ReactElement } from "react";
import { Dim, Fill, Frame, Label, Line, Ring, Sheet } from "./kit";

export function TimelineBlueprint(): ReactElement {
  return (
    <Sheet note="ink to 60% of the window · a year slides one character · 420 ms">
      <Line a={[120, 24]} b={[120, 176]} kind="dim" i={0} />
      <Line a={[120, 24]} b={[120, 108]} kind="key" i={2} />
      <Ring c={[120, 24]} r={4.5} kind="key" i={3} />
      <Ring c={[120, 84]} r={4.5} kind="key" i={4} />
      <Ring c={[120, 144]} r={4.5} i={5} />
      <Fill d="M136 20 h84 v7 h-84 z M136 34 h112 v4 h-112 z M136 140 h70 v7 h-70 z M136 154 h104 v4 h-104 z" i={6} />
      <Fill d="M136 80 h96 v7 h-96 z M136 94 h118 v4 h-118 z" tone="key" i={7} />
      <Frame x={34} y={16} w={62} h={24} r={4} kind="con" i={8} />
      <Label at={[65, 32]}>2023</Label>
      <Line a={[24, 108]} b={[280, 108]} kind="keydash" i={9} />
      <Label at={[272, 102]} small>
        60%
      </Label>
      <Dim a={[34, 40]} b={[96, 40]} label="sticks" side={-1} offset={12} />
    </Sheet>
  );
}
