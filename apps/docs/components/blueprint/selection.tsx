import type { ReactElement } from "react";
import { Dim, Fill, Frame, Handles, Label, Path, Sheet } from "./kit";

export function SelectionBlueprint(): ReactElement {
  return (
    <Sheet note="across early, down late · 460 ms · nothing waits for it">
      <Frame x={40} y={20} w={56} h={56} r={8} i={0} />
      <Frame x={104} y={20} w={56} h={56} r={8} i={1} />
      <Frame x={168} y={20} w={56} h={56} r={8} kind="key" i={2} />
      <Frame x={171.4} y={23.4} w={49.2} h={49.2} r={5} kind="con" i={3} />
      <Handles x={168} y={20} w={56} h={56} />
      <Frame x={86} y={136} w={148} h={32} r={16} i={5} />
      <Frame x={98} y={143} w={18} h={18} r={3} kind="con" i={6} />
      <Frame x={98} y={143} w={18} h={18} r={3} kind="key" i={7} />
      <Fill d="M126 150 h28 v4 h-28 z M166 150 h20 v4 h-20 z M196 150 h20 v4 h-20 z" i={8} />
      <Path d="M196 48 C150 52 108 78 107 143" kind="keydash" i={9} />
      <Frame x={122} y={64} w={30} h={30} r={5} kind="con" i={10} />
      <Dim a={[224, 20]} b={[224, 76]} label="1" offset={12} />
      <Dim a={[220.6, 72.6]} b={[171.4, 72.6]} label="0.94" offset={14} />
      <Label at={[242, 155]} small>
        rises to meet it
      </Label>
    </Sheet>
  );
}
