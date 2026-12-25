import type { ReactElement } from "react";
import { Arrow, Frame, Label, Line, Sheet } from "./kit";

export function CopyBlueprint(): ReactElement {
  return (
    <Sheet note="sheets slide together · the tick is drawn · 320 ms">
      <Frame x={78} y={46} w={56} h={56} r={14} i={0} />
      <Frame x={54} y={70} w={56} h={56} r={14} kind="key" i={2} />
      <Arrow a={[150, 90]} b={[186, 90]} kind="key" i={4} />
      <Line a={[210, 90]} b={[232, 112]} kind="key" i={6} />
      <Line a={[232, 112]} b={[272, 66]} kind="key" i={7} />
      <Label at={[94, 148]} small>
        copy
      </Label>
      <Label at={[240, 148]} small>
        copied
      </Label>
    </Sheet>
  );
}
