import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Line, Sheet } from "./kit";

export function EventCalendarBlueprint(): ReactElement {
  return (
    <Sheet note="only the copy moves · nothing is drawn again">
      <Frame x={44} y={20} w={232} h={146} r={10} i={0} />
      <Line a={[44, 42]} b={[276, 42]} i={1} />
      {[102, 160, 218].map((x, i) => (
        <Line key={x} a={[x, 42]} b={[x, 166]} kind="con" i={2 + i} />
      ))}
      {[66, 90, 114, 138].map((y, i) => (
        <Line key={y} a={[44, y]} b={[276, y]} kind="grid" i={3 + i} />
      ))}
      <Frame x={106} y={27} w={108} h={10} r={3} i={6} />
      <Frame x={48} y={54} w={50} h={36} r={5} i={7} />
      <Fill d="M48 56 h3 v32 h-3 z" tone="line" i={7} />
      <Frame x={106} y={108} w={24} h={36} r={5} i={8} />
      <Frame x={132} y={120} w={24} h={36} r={5} i={9} />
      <Frame x={164} y={90} w={50} h={48} r={5} kind="keydash" i={10} />
      <Frame x={174} y={83} w={50} h={48} r={5} kind="key" i={11} />
      <Arrow a={[102, 74]} b={[168, 88]} kind="key" i={12} />
      <Dim a={[276, 90]} b={[276, 138]} label="2 hours" offset={10} />
      <Label at={[199, 101]} anchor="middle" small>
        11:00–13:00
      </Label>
      <Label at={[118, 152]} anchor="middle" small>
        lanes
      </Label>
      <Label at={[38, 90]} anchor="end" small>
        11
      </Label>
      <Label at={[38, 66]} anchor="end" small>
        10
      </Label>
    </Sheet>
  );
}
