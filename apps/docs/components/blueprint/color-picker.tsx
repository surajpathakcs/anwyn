import type { ReactElement } from "react";
import { Dim, Fill, Frame, Handles, Label, Line, Ring, Sheet } from "./kit";

export function ColorPickerBlueprint(): ReactElement {
  return (
    <Sheet note="the lens is where they meet · keeps its hue through grey and black">
      <Frame x={84} y={22} w={152} h={92} r={8} i={0} />
      <Handles x={84} y={22} w={152} h={92} />
      <Line a={[178, 22]} b={[178, 114]} kind="keydash" i={5} />
      <Line a={[84, 52]} b={[236, 52]} kind="keydash" i={5} />
      <Fill d="M178 44 a8 8 0 1 0 0.01 0 z" tone="soft" i={6} />
      <Ring c={[178, 52]} r={8} kind="key" i={7} />
      <Ring c={[178, 52]} r={14} kind="con" i={8} />
      <Dim a={[84, 22]} b={[178, 22]} label="saturation" offset={9} side={1} />
      <Dim a={[236, 52]} b={[236, 114]} label="brightness" offset={14} />
      <Frame x={84} y={126} w={152} h={8} r={4} i={2} />
      <Ring c={[104, 130]} r={7} kind="key" i={9} />
      <Label at={[72, 130]} anchor="end" small>
        hue
      </Label>
      <Frame x={84} y={146} w={22} h={22} r={5} i={3} />
      <Fill d="M114 151 h40 v4 h-40 z M114 161 h26 v4 h-26 z" i={4} />
      <Label at={[166, 152]} small>
        its name
      </Label>
      <Label at={[166, 163]} small>
        5.6:1 AA
      </Label>
    </Sheet>
  );
}
