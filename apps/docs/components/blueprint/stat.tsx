import type { ReactElement } from "react";
import { Curve, Dim, Fill, Frame, Label, Leader, Ring, Sheet } from "./kit";

export function StatBlueprint(): ReactElement {
  return (
    <Sheet note="digits roll · 800 ms · from where they are">
      <Frame x={70} y={24} w={180} h={138} r={14} i={0} />
      <Label at={[86, 42]}>Cancellations</Label>
      <Frame x={86} y={54} w={22} h={32} r={3} kind="key" i={2} />
      <Frame x={112} y={54} w={22} h={32} r={3} kind="con" i={3} />
      <Frame x={86} y={96} w={66} h={18} r={9} i={4} />
      <Fill d="M94 109 l5 -8 5 8 z" tone="key" i={5} />
      <Label at={[108, 105.5]} small>
        Up 2
      </Label>
      <Label at={[160, 105.5]} small>
        was 3
      </Label>
      <Curve
        points={[
          [70, 140],
          [110, 152],
          [150, 144],
          [190, 144],
          [234, 128],
        ]}
        kind="key"
        i={7}
      />
      <Ring c={[234, 128]} r={3} kind="key" i={9} />
      <Leader from={[272, 60]} to={[134, 68]} label="rolls" i={10} />
      <Dim a={[70, 24]} b={[250, 24]} label="as wide as its column" offset={8} />
    </Sheet>
  );
}
