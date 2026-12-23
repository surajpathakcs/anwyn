import type { ReactElement } from "react";
import { Dim, Fill, Frame, Label, Line, Sheet } from "./kit";

export function ChartBlueprint(): ReactElement {
  return (
    <Sheet note="snap by x · glide 220 ms · draw 1100 ms">
      <Line a={[40, 150]} b={[388, 150]} kind="dim" i={0} />
      <Line a={[40, 106]} b={[388, 106]} kind="dim" i={1} />
      <Line a={[40, 62]} b={[388, 62]} kind="dim" i={2} />
      <Line a={[40, 140]} b={[127, 118]} kind="key" i={3} />
      <Line a={[127, 118]} b={[214, 74]} kind="key" i={4} />
      <Line a={[214, 74]} b={[301, 62]} kind="key" i={5} />
      <Line a={[301, 62]} b={[388, 112]} kind="key" i={6} />
      <Line a={[214, 36]} b={[214, 150]} kind="keydash" i={7} />
      <Frame x={228} y={88} w={84} h={46} r={8} i={8} />
      <Fill d="M238 98 h36 v5 h-36 z M238 114 h22 v4 h-22 z M286 114 h16 v4 h-16 z" i={9} />
      <Dim a={[214, 36]} b={[228, 36]} label="beside" offset={8} />
      <Label at={[214, 166]} small>
        nearest
      </Label>
    </Sheet>
  );
}
