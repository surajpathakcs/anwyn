import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Leader, Line, Sheet } from "./kit";

export function DataGridBlueprint(): ReactElement {
  return (
    <Sheet note="shown at once · put back if it's refused">
      <Frame x={52} y={34} w={196} h={120} r={8} i={0} />
      <Line a={[52, 54]} b={[248, 54]} i={1} />
      <Line a={[104, 34]} b={[104, 154]} i={2} />
      {[74, 94, 114, 134].map((y, i) => (
        <Line key={y} a={[52, y]} b={[248, y]} kind="grid" i={3 + i} />
      ))}
      {[152, 200].map((x, i) => (
        <Line key={x} a={[x, 34]} b={[x, 154]} kind="grid" i={5 + i} />
      ))}
      <Fill d="M104 74 h96 v40 h-96 z" tone="soft" i={8} />
      <Frame x={104} y={74} w={96} h={40} kind="key" i={9} />
      <Frame x={104} y={114} w={96} h={20} kind="keydash" i={11} />
      <Frame x={197} y={111} w={6} h={6} r={1} kind="key" i={12} />
      <Arrow a={[212, 116]} b={[212, 134]} kind="key" i={13} />
      <Label at={[128, 84]} anchor="middle" small>
        110
      </Label>
      <Label at={[128, 104]} anchor="middle" small>
        120
      </Label>
      <Label at={[128, 124]} anchor="middle" small>
        130
      </Label>
      <Label at={[78, 44]} anchor="middle" small>
        pinned
      </Label>
      <Leader from={[262, 84]} to={[196, 79]} label="saving" />
      <Dim a={[52, 134]} b={[52, 154]} side={-1} label="row" offset={10} />
      <Dim a={[104, 34]} b={[152, 34]} label="width" offset={8} />
    </Sheet>
  );
}
