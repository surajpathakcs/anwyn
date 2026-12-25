import type { ReactElement } from "react";
import { Dim, Fill, Frame, Label, Line, Sheet } from "./kit";

const rows = [42, 66, 90, 114, 138];

export function TimePickerBlueprint(): ReactElement {
  return (
    <Sheet note="two drums · the page's own scrolling · rests on a time">
      <Frame x={72} y={24} w={176} h={140} r={14} i={0} />
      <Frame x={84} y={84} w={152} h={24} r={8} kind="key" i={3} />
      <Line a={[160, 36]} b={[160, 152]} kind="con" i={2} />
      {rows.flatMap((y, i) => [
        <Fill key={`h${y}`} d={`M112 ${y + 9} h16 v5 h-16 z`} tone={i === 2 ? undefined : "soft"} i={4 + i} />,
        <Fill key={`m${y}`} d={`M192 ${y + 9} h16 v5 h-16 z`} tone={i === 2 ? undefined : "soft"} i={4 + i} />,
      ])}
      <Dim a={[72, 84]} b={[72, 108]} label="44 px" offset={-14} />
      <Label at={[120, 34]} small>
        hour
      </Label>
      <Label at={[200, 34]} small>
        minutes
      </Label>
    </Sheet>
  );
}
