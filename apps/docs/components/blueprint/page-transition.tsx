import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Handles, Label, Line, Path, Sheet } from "./kit";

export function PageTransitionBlueprint(): ReactElement {
  return (
    <Sheet note="the old page sinks to 0.93 and dims · the new one rises over it">
      <Frame x={104} y={22} w={112} h={76} r={5} kind="con" i={0} />
      <Frame x={108} y={18} w={104} h={71} r={5} i={1} />
      <Fill d="M116 30 h34 v5 h-34 z M116 39 h52 v3 h-52 z" i={2} />
      <Path d="M96 160 V88 A12 12 0 0 1 108 76 H212 A12 12 0 0 1 224 88 V160" kind="key" i={4} />
      <Line a={[96, 160]} b={[224, 160]} kind="keydash" i={5} />
      <Fill d="M110 94 h46 v7 h-46 z M110 107 h70 v3 h-70 z M110 114 h58 v3 h-58 z" tone="key" i={6} />
      <Handles x={96} y={76} w={128} h={84} />
      <Arrow a={[160, 152]} b={[160, 126]} kind="key" i={8} />
      <Dim a={[224, 76]} b={[224, 160]} label="100%" offset={16} />
      <Dim a={[108, 18]} b={[108, 76]} label="9%" side={-1} offset={16} />
      <Label at={[244, 32]} small>
        old page
      </Label>
      <Line a={[240, 32]} b={[214, 40]} kind="dim" i={20} />
      <Label at={[262, 104]} small>
        950 ms
      </Label>
    </Sheet>
  );
}
