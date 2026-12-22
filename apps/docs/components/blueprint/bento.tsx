import type { ReactElement } from "react";
import { Dim, Fill, Frame, Label, Path, Ring, Sheet } from "./kit";

const LIGHT = [166, 98] as const;

export function BentoBlueprint(): ReactElement {
  return (
    <Sheet note="one light, x and y on the grid · each card adds its own offset">
      <Frame x={56} y={22} w={104} h={72} r={7} i={0} />
      <Frame x={166} y={22} w={49} h={72} r={7} i={1} />
      <Frame x={221} y={22} w={49} h={33} r={7} i={2} />
      <Frame x={221} y={61} w={49} h={33} r={7} i={2} />
      <Frame x={56} y={100} w={104} h={60} r={7} i={3} />
      <Frame x={166} y={100} w={104} h={60} r={7} i={3} />
      <Fill d="M66 78 h44 v5 h-44 z M176 78 h24 v5 h-24 z M66 144 h36 v5 h-36 z M176 144 h40 v5 h-40 z" i={4} />
      <Path d="M126 94 H153 A7 7 0 0 0 160 87 V62" kind="key" i={6} />
      <Path d="M166 62 V87 A7 7 0 0 0 173 94 H206" kind="key" i={6} />
      <Path d="M126 100 H153 A7 7 0 0 1 160 107 V134" kind="key" i={6} />
      <Path d="M166 134 V107 A7 7 0 0 1 173 100 H206" kind="key" i={6} />
      <Ring c={LIGHT} r={41} kind="keydash" i={7} />
      <Ring c={LIGHT} r={1.6} kind="key" i={7} />
      <Dim a={[56, 22]} b={[160, 22]} label="2 cells" offset={8} />
      <Dim a={[270, 100]} b={[270, 160]} label="1 row" offset={12} />
      <Label at={[212, 124]} small>
        15rem
      </Label>
    </Sheet>
  );
}
