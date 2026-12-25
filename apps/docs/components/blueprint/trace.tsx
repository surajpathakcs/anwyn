import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Line, Ring, Sheet } from "./kit";

export function TraceBlueprint(): ReactElement {
  return (
    <Sheet note="old title out, new one in · 340 ms">
      <Fill d="M84 40 h104 v5 h-104 z" tone="soft" i={1} />
      <Frame x={56} y={58} w={208} h={34} r={8} kind="key" i={2} />
      <Ring c={[72, 75]} r={4} kind="key" i={3} />
      <Fill d="M84 72 h128 v5 h-128 z" tone="key" i={4} />
      <Fill d="M84 105 h88 v5 h-88 z" tone="soft" i={5} />
      <Arrow a={[226, 112]} b={[226, 40]} kind="key" i={6} />
      <Dim a={[264, 58]} b={[264, 92]} label="one line" offset={10} />
      <Line a={[56, 132]} b={[264, 132]} kind="con" i={8} />
      <Label at={[56, 148]} small>
        what follows never moves
      </Label>
    </Sheet>
  );
}
