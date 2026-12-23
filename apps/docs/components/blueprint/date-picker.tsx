import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Line, Sheet } from "./kit";

const columns = Array.from({ length: 7 }, (_, i) => 62 + i * 28);
const rows = [46, 74, 102, 130];

export function DatePickerBlueprint(): ReactElement {
  return (
    <Sheet note="one band · cut by week · round only at its ends · 240 ms">
      <Frame x={48} y={18} w={224} h={146} r={10} i={0} />
      <Line a={[48, 42]} b={[272, 42]} kind="con" i={2} />
      <Fill d="M62 28 h44 v5 h-44 z" i={3} />
      {rows.flatMap((y) =>
        columns.map((x) => <Fill key={`${x},${y}`} d={`M${x + 9} ${y + 10} h10 v4 h-10 z`} i={4} />),
      )}
      {/* The stay: from the fifth day of one week to the third of the next. */}
      <Fill d="M184 75 h70 v24 h-70 z" tone="soft" i={6} />
      <Fill d="M62 103 h75 a9 9 0 0 1 9 9 v6 a9 9 0 0 1 -9 9 h-75 z" tone="soft" i={6} />
      <Frame x={175} y={75} w={26} h={24} r={8} kind="key" i={8} />
      <Frame x={119} y={103} w={26} h={24} r={8} kind="key" i={9} />
      <Line a={[254, 87]} b={[266, 87]} kind="keydash" i={10} />
      <Line a={[62, 115]} b={[54, 115]} kind="keydash" i={10} />
      <Arrow a={[152, 122]} b={[168, 122]} kind="key" i={12} />
      <Dim a={[62, 46]} b={[90, 46]} label="1 day" offset={-101} />
      <Dim a={[272, 46]} b={[272, 158]} label="4 to 6 weeks" offset={12} />
      <Label at={[188, 66]} small>
        from
      </Label>
      <Label at={[121, 136]} small>
        to
      </Label>
    </Sheet>
  );
}
