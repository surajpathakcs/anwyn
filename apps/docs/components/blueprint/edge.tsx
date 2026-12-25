import type { ReactElement } from "react";
import { Curve, Dim, Fill, Frame, Label, Leader, Line, Ring, Sheet } from "./kit";

const at = (s: number): readonly [number, number] => {
  // Along the top, round a corner of 34, and down.
  if (s < 126) return [80 + s, 44];
  const turn = (s - 126) / 34;
  if (turn < Math.PI / 2) return [206 + 34 * Math.sin(turn), 78 - 34 * Math.cos(turn)];
  return [240, 78 + s - 126 - 17 * Math.PI];
};
const between = (from: number, to: number) => Array.from({ length: 41 }, (_, i) => at(from + ((to - from) * i) / 40));

export function EdgeBlueprint(): ReactElement {
  return (
    <Sheet note="240 px a second · tail 210 px · hot spot 7 to 15 px">
      <Frame x={46} y={44} w={194} h={112} r={34} i={0} />
      <Frame x={52} y={50} w={182} h={100} r={28} kind="con" i={1} />
      <Fill d="M46 100 h6 v12 h-6 z" tone="soft" i={2} />
      <Curve points={between(40, 172)} kind="key" i={5} />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <Ring key={i} c={at(40 + i * 22)} r={i === 6 ? 4.5 : 1.8} kind="key" i={6 + i} />
      ))}
      <Line a={[206, 78]} b={[206, 44]} kind="con" i={4} />
      <Line a={[206, 78]} b={[240, 78]} kind="con" i={4} />
      <Label at={[196, 88]} small>
        r
      </Label>
      <Dim a={[120, 44]} b={[142, 44]} label="equal steps" offset={12} />
      <Leader from={[262, 62]} to={at(172)} label="hot spot" />
      <Leader from={[70, 72]} to={at(46)} label="tail" />
    </Sheet>
  );
}
