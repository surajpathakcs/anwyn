import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Handles, Label, Line, Sheet } from "./kit";

export function PopoverBlueprint(): ReactElement {
  return (
    <Sheet note="grows from the edge of its button · 200 ms in, 130 ms out">
      <Frame x={128} y={22} w={64} h={24} r={12} i={0} />
      <Fill d="M144 32 h32 v4 h-32 z" i={1} />
      <Frame x={90} y={58} w={140} h={104} r={10} kind="key" i={4} />
      <Frame x={118} y={52} w={84} h={62} r={7} kind="con" i={3} />
      <Line a={[160, 46]} b={[90, 162]} kind="keydash" i={6} />
      <Line a={[160, 46]} b={[230, 162]} kind="keydash" i={6} />
      <Arrow a={[160, 62]} b={[160, 100]} kind="key" i={8} />
      <Fill d="M104 122 h44 v4 h-44 z M196 122 h20 v4 h-20 z M104 134 h36 v4 h-36 z M200 134 h16 v4 h-16 z" i={7} />
      <Frame x={104} y={144} w={112} h={10} r={4} i={7} />
      <Handles x={90} y={58} w={140} h={104} />
      <Dim a={[230, 46]} b={[230, 58]} label="8" offset={14} />
      <Dim a={[90, 162]} b={[90, 58]} label="its room" offset={14} />
      <Label at={[166, 52]} small>
        from here
      </Label>
    </Sheet>
  );
}
