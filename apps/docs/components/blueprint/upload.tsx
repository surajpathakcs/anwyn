import type { ReactElement } from "react";
import { Arrow, Fill, Frame, Label, Path, Sheet } from "./kit";

export function UploadBlueprint(): ReactElement {
  return (
    <Sheet note="three at once · ring, then tick">
      <Frame x={60} y={20} w={200} h={80} r={12} i={0} />
      <Path d="M160 66 V42 M150 52 L160 42 L170 52 M144 74 H176" kind="key" i={2} />
      <Frame x={60} y={114} w={96} h={44} r={9} i={4} />
      <Frame x={164} y={114} w={96} h={44} r={9} i={5} />
      <Path d="M82 125 a11 11 0 1 1 -11 11" kind="key" i={7} />
      <Path d="M180 136 l4 4 l8 -9" kind="key" i={8} />
      <Fill d="M106 128 h38 v5 h-38 z M106 140 h24 v4 h-24 z M210 128 h38 v5 h-38 z M210 140 h24 v4 h-24 z" i={9} />
      <Arrow a={[278, 44]} b={[226, 76]} kind="key" i={10} />
      <Label at={[266, 36]} small>
        let go
      </Label>
    </Sheet>
  );
}
