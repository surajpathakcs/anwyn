import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Handles, Label, Line, Sheet } from "./kit";

const word = (x: number, w: number): string => `M${x} 71 h${w} v6 h${-w} z`;

export function TabsBlueprint(): ReactElement {
  return (
    <Sheet note="the leading side takes 240 ms, the following side 460 ms">
      <Frame x={40} y={56} w={240} h={36} r={18} i={0} />
      <Frame x={43} y={59} w={72} h={30} r={15} kind="con" i={1} />
      <Frame x={202} y={59} w={75} h={30} r={15} kind="con" i={1} />
      <Fill d={word(60, 38)} i={2} />
      <Fill d={word(224, 32)} i={2} />
      <Frame x={84} y={59} w={134} h={30} r={15} kind="key" i={4} />
      <Fill d={word(140, 40)} tone="key" i={5} />
      <Handles x={84} y={59} w={134} h={30} />
      <Arrow a={[222, 48]} b={[270, 48]} kind="key" i={7} />
      <Arrow a={[88, 48]} b={[108, 48]} kind="key" i={7} />
      <Label at={[246, 40]} anchor="middle" small>
        leads
      </Label>
      <Label at={[98, 40]} anchor="middle" small>
        follows
      </Label>
      <Dim a={[84, 89]} b={[218, 89]} label="stretched" side={-1} offset={16} />
      <Line a={[40, 128]} b={[280, 128]} kind="grid" i={9} />
      <Frame x={64} y={138} w={64} h={30} r={3} kind="con" i={10} />
      <Frame x={152} y={138} w={104} h={30} r={3} i={10} />
      <Arrow a={[150, 153]} b={[132, 153]} i={11} />
    </Sheet>
  );
}
