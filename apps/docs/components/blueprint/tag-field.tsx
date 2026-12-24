import type { ReactElement } from "react";
import { Arrow, Fill, Frame, Label, Line, Sheet } from "./kit";

export function TagFieldBlueprint(): ReactElement {
  return (
    <Sheet note="the words don't stir · the gap closes in 320 ms">
      <Frame x={30} y={56} w={260} h={62} r={12} i={0} />
      <Fill d="M46 65 h44 v4 h-44 z" i={2} />
      <Frame x={38} y={78} w={66} h={28} r={6} i={2} />
      <Fill d="M46 89 h34 v6 h-34 z" i={3} />
      <Frame x={110} y={78} w={84} h={28} r={6} kind="key" i={6} />
      <Fill d="M118 89 h52 v6 h-52 z" tone="key" i={4} />
      <Line a={[180, 89]} b={[186, 95]} kind="key" i={7} />
      <Line a={[186, 89]} b={[180, 95]} kind="key" i={7} />
      <Line a={[208, 82]} b={[208, 102]} i={8} />
      <Arrow a={[208, 134]} b={[152, 134]} kind="key" i={9} />
      <Label at={[180, 146]} anchor="middle" small>
        one arrow key
      </Label>
      <Line a={[110, 74]} b={[110, 46]} kind="dim" i={10} />
      <Line a={[118, 86]} b={[118, 46]} kind="dim" i={10} />
      <Label at={[114, 38]} anchor="middle" small>
        0.5 em
      </Label>
      <Label at={[222, 92]} small>
        the line
      </Label>
    </Sheet>
  );
}
