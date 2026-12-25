import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Line, Sheet } from "./kit";

export function NotificationsBlueprint(): ReactElement {
  return (
    <Sheet note="new ones wait · the row under the eye holds">
      <Frame x={60} y={24} w={200} h={156} r={6} i={0} />
      <Frame x={132} y={32} w={56} h={16} r={8} kind="key" i={2} />
      <Label at={[160, 40]} anchor="middle" small>
        2 new
      </Label>
      <Fill d="M76 62 h64 v4 h-64 z M76 71 h120 v3 h-120 z" i={4} />
      <Line a={[60, 84]} b={[260, 84]} kind="con" i={5} />
      <Fill d="M76 98 h80 v4 h-80 z M76 107 h140 v3 h-140 z" i={6} />
      <Line a={[60, 120]} b={[260, 120]} kind="con" i={7} />
      <Fill d="M76 134 h56 v4 h-56 z M76 143 h104 v3 h-104 z" i={8} />
      <Line a={[36, 104]} b={[284, 104]} kind="keydash" i={10} />
      <Label at={[292, 104]} small>
        holds
      </Label>
      <Arrow a={[200, 138]} b={[252, 138]} kind="key" i={12} />
      <Dim a={[60, 84]} b={[60, 120]} label="a row" offset={14} />
    </Sheet>
  );
}
