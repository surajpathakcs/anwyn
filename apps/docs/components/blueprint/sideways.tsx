import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Line, Sheet } from "./kit";

export function SidewaysBlueprint(): ReactElement {
  return (
    <Sheet note="height = window + distance / pace · one transform · left alone on touch">
      <Frame x={60} y={30} w={180} h={120} r={6} kind="key" i={0} />
      <Label at={[60, 22]} small>
        window, held still
      </Label>
      <Frame x={80} y={64} w={64} h={62} r={5} i={2} />
      <Frame x={152} y={64} w={46} h={62} r={5} i={3} />
      <Frame x={206} y={64} w={74} h={62} r={5} i={4} />
      <Frame x={288} y={64} w={26} h={62} r={5} kind="con" i={5} />
      <Fill d="M86 70 h52 v36 h-52 z M212 70 h62 v36 h-62 z" tone="soft" i={6} />
      <Fill d="M86 112 h34 v4 h-34 z M158 72 h34 v4 h-34 z M158 82 h28 v4 h-28 z M212 112 h40 v4 h-40 z" i={7} />
      <Arrow a={[204, 46]} b={[96, 46]} kind="key" i={8} />
      <Line a={[80, 138]} b={[220, 138]} kind="con" i={9} />
      <Line a={[80, 138]} b={[136, 138]} kind="key" i={10} />
      <Label at={[150, 145]} anchor="middle" small>
        progress
      </Label>
      <Arrow a={[30, 46]} b={[30, 134]} kind="key" i={11} />
      <Label at={[30, 143]} anchor="middle" small>
        scroll
      </Label>
      <Dim a={[60, 64]} b={[80, 64]} label="pad" offset={5} />
      <Dim a={[144, 64]} b={[152, 64]} label="gap" offset={5} />
      <Dim a={[240, 150]} b={[314, 150]} label="distance" offset={12} side={-1} />
    </Sheet>
  );
}
