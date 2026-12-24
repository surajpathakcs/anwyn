import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Sheet } from "./kit";

export function FormBlueprint(): ReactElement {
  return (
    <Sheet note="the first wrong field comes to the middle and takes the focus">
      <Frame x={70} y={20} w={150} h={26} r={7} i={0} />
      <Fill d="M80 31 h52 v4 h-52 z" i={1} />
      <Frame x={70} y={58} w={150} h={26} r={7} kind="key" i={2} />
      <Fill d="M80 69 h34 v4 h-34 z" i={3} />
      <Fill d="M80 90 h76 v4 h-76 z" tone="soft" i={4} />
      <Fill d="M70 112 h48 v4 h-48 z M126 112 h26 v4 h-26 z M160 112 h26 v4 h-26 z" tone="soft" i={5} />
      <Frame x={70} y={128} w={66} h={22} r={11} i={6} />
      <Fill d="M90 137 h26 v4 h-26 z" i={7} />
      <Arrow a={[186, 108]} b={[222, 74]} kind="key" i={8} />
      <Label at={[232, 92]} small>
        go to it
      </Label>
      <Dim a={[70, 20]} b={[70, 84]} label="fields" offset={12} side={-1} />
      <Dim a={[70, 150]} b={[136, 150]} label="as wide as its word" offset={10} side={-1} />
    </Sheet>
  );
}
