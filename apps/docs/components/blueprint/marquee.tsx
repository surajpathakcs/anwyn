import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Line, Sheet } from "./kit";

export function MarqueeBlueprint(): ReactElement {
  return (
    <Sheet note="offset modulo one group · repeated until the window is covered">
      <Frame x={80} y={62} w={160} h={64} r={8} kind="key" i={0} />
      {[18, 70, 122].map((x, i) => (
        <Frame key={x} x={x} y={78} w={44} h={32} r={6} i={2 + i} />
      ))}
      {[174, 226, 278].map((x, i) => (
        <Frame key={x} x={x} y={78} w={i === 2 ? 30 : 44} h={32} r={6} kind="con" i={5 + i} />
      ))}
      <Fill d="M28 92 h24 v4 h-24 z M80 92 h24 v4 h-24 z M132 92 h24 v4 h-24 z" i={8} />
      <Line a={[170, 68]} b={[170, 120]} kind="con" i={9} />
      <Arrow a={[190, 44]} b={[130, 44]} kind="key" i={10} />
      <Dim a={[18, 110]} b={[174, 110]} label="one group" offset={24} side={-1} />
      <Dim a={[80, 62]} b={[240, 62]} label="window" offset={34} />
      <Label at={[244, 140]} anchor="middle" small>
        copy
      </Label>
    </Sheet>
  );
}
