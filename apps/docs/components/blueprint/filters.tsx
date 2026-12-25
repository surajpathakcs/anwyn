import type { ReactElement } from "react";
import { Dim, Fill, Frame, Handles, Label, Line, Sheet } from "./kit";

export function FiltersBlueprint(): ReactElement {
  return (
    <Sheet note="field, verb, value · one stop for Tab, arrows between">
      <Frame x={36} y={42} w={172} h={26} r={8} i={0} />
      <Line a={[84, 42]} b={[84, 68]} kind="con" i={2} />
      <Line a={[106, 42]} b={[106, 68]} kind="con" i={2} />
      <Line a={[184, 42]} b={[184, 68]} kind="con" i={2} />
      <Label at={[60, 55]} anchor="middle" i={4}>
        Room
      </Label>
      <Label at={[95, 55]} anchor="middle" i={4}>
        is
      </Label>
      <Label at={[145, 55]} anchor="middle" i={4}>
        Loft or Garden
      </Label>
      <Line a={[193, 52]} b={[199, 58]} i={5} />
      <Line a={[199, 52]} b={[193, 58]} i={5} />
      <Frame x={216} y={42} w={62} h={26} r={8} i={3} />
      <Label at={[247, 55]} anchor="middle" i={5}>
        Add filter
      </Label>
      <Frame x={106} y={74} w={112} h={96} r={9} kind="key" i={6} />
      <Line a={[106, 94]} b={[218, 94]} kind="con" i={8} />
      <Fill
        d="M116 82 h30 v4 h-30 z M116 104 h26 v4 h-26 z M116 122 h34 v4 h-34 z M116 140 h36 v4 h-36 z M116 158 h28 v4 h-28 z"
        i={9}
      />
      <Fill d="M110 98 h104 v16 h-104 z" tone="soft" i={10} />
      <Line a={[200, 106]} b={[203, 109]} kind="key" i={11} />
      <Line a={[203, 109]} b={[208, 102]} kind="key" i={11} />
      <Line a={[200, 124]} b={[203, 127]} kind="key" i={11} />
      <Line a={[203, 127]} b={[208, 120]} kind="key" i={11} />
      <Handles x={106} y={74} w={112} h={96} />
      <Dim a={[36, 42]} b={[208, 42]} label="one filter" offset={12} />
      <Dim a={[218, 74]} b={[218, 170]} label="its room" offset={14} />
    </Sheet>
  );
}
