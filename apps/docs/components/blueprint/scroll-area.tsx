import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Sheet } from "./kit";

const lines = [14, 32, 50, 68, 86, 104, 122, 140, 158];

export function ScrollAreaBlueprint(): ReactElement {
  return (
    <Sheet note="bar ÷ rail = seen ÷ all there is">
      <Frame x={70} y={6} w={120} h={164} r={6} kind="con" i={0} />
      {lines.map((y, i) => (
        <Fill key={y} d={`M82 ${y} h${[70, 84, 58, 76][i % 4]} v6 h-${[70, 84, 58, 76][i % 4]} z`} i={1 + i} />
      ))}
      <Fill d="M70 44 h120 v16 h-120 z M70 108 h120 v16 h-120 z" tone="soft" i={6} />
      <Frame x={70} y={44} w={120} h={80} r={6} i={4} />
      <Frame x={179} y={62.5} w={6} h={39} r={3} kind="key" i={8} />
      <Arrow a={[200, 74]} b={[200, 98]} kind="key" i={10} />
      <Dim a={[190, 44]} b={[190, 124]} label="seen" offset={26} />
      <Dim a={[190, 6]} b={[190, 170]} label="all there is" offset={54} />
      <Label at={[62, 52]} anchor="end" small>
        fades
      </Label>
      <Label at={[62, 116]} anchor="end" small>
        fades
      </Label>
    </Sheet>
  );
}
