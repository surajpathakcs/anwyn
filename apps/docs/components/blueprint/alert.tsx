import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Line, Path, Sheet } from "./kit";

export function AlertBlueprint(): ReactElement {
  return (
    <Sheet note="height, padding and gap together · 420 ms open · 260 ms shut">
      <Fill d="M60 24 h92 v8 h-92 z" tone="line" i={0} />
      <Frame x={60} y={46} w={190} h={66} r={9} kind="con" i={2} />
      <Path d="M60 79 V55 a9 9 0 0 1 9 -9 H241 a9 9 0 0 1 9 9 V79" i={3} />
      <Line a={[60, 79]} b={[250, 79]} kind="key" i={5} />
      <Path d="M80 56 l8.5 15 h-17 z M80 61 v4.5" kind="key" i={4} />
      <Fill d="M98 57 h84 v6 h-84 z M98 67 h116 v4 h-116 z" i={4} />
      <Fill d="M60 90 h190 v8 h-190 z M60 104 h150 v8 h-150 z" i={6} />
      <Line a={[60, 134]} b={[250, 134]} kind="con" i={7} />
      <Line a={[60, 146]} b={[210, 146]} kind="con" i={7} />
      <Arrow a={[272, 96]} b={[272, 130]} kind="key" i={8} />
      <Dim a={[60, 46]} b={[60, 112]} label="its height" offset={12} side={-1} />
      <Label at={[60, 160]} small>
        where the page will be
      </Label>
    </Sheet>
  );
}
