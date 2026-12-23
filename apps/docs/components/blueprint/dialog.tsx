import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Handles, Label, Line, Sheet } from "./kit";

export function DialogBlueprint(): ReactElement {
  return (
    <Sheet note="centre on centre · cut to the button, then uncovered · 560 ms">
      <Frame x={150} y={22} w={128} h={92} r={9} i={0} />
      <Fill d="M162 36 h62 v6 h-62 z M162 48 h84 v4 h-84 z M162 90 h104 v12 h-104 z" i={2} />
      <Frame x={26} y={78} w={128} h={92} r={9} kind="con" i={4} />
      <Frame x={64} y={114} w={52} h={20} r={10} kind="key" i={6} />
      <Fill d="M76 122 h28 v4 h-28 z" tone="key" i={7} />
      <Handles x={64} y={114} w={52} h={20} />
      <Line a={[90, 124]} b={[214, 68]} kind="keydash" i={8} />
      <Arrow a={[180, 83.4]} b={[198, 75.2]} kind="key" i={9} />
      <Dim a={[64, 134]} b={[26, 134]} label="cut" offset={10} />
      <Dim a={[278, 22]} b={[278, 114]} label="full size" offset={12} />
      <Label at={[160, 140]} small>
        unseen
      </Label>
      <Line a={[158, 138]} b={[140, 146]} kind="dim" i={10} />
    </Sheet>
  );
}
