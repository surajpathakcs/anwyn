import type { ReactElement } from "react";
import { Dim, Fill, Frame, Label, Line, Sheet } from "./kit";

export function SliderBlueprint(): ReactElement {
  return (
    <Sheet note="press anywhere · the nearest thumb travels · 420 ms">
      <Fill d="M50 120 h14 v-14 h12 v14 h4 v-34 h12 v34 h4 v-52 h12 v52 h4 v-40 h12 v40 h4 v-22 h12 v22 z" i={0} />
      <Frame x={30} y={128} w={260} h={8} r={4} i={1} />
      <Frame x={96} y={129} w={72} h={6} r={3} kind="key" i={2} />
      <Frame x={85} y={121} w={22} h={22} r={11} kind="key" i={3} />
      <Frame x={157} y={121} w={22} h={22} r={11} kind="key" i={4} />
      <Frame x={66} y={60} w={54} h={20} r={10} i={5} />
      <Frame x={126} y={60} w={54} h={20} r={10} i={6} />
      <Line a={[96, 121]} b={[93, 80]} kind="keydash" i={7} />
      <Line a={[168, 121]} b={[153, 80]} kind="keydash" i={8} />
      <Dim a={[120, 60]} b={[126, 60]} label="pushed apart" offset={10} />
      <Label at={[260, 152]} small>
        gives past the end
      </Label>
    </Sheet>
  );
}
