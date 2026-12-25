import type { ReactElement } from "react";
import { Arrow, Curve, Dim, Fill, Frame, Label, Sheet } from "./kit";

/** A thread between (96, 70) and (228, 70) that hangs `sag` lower in the middle, and lags `lag` to the left. */
const thread = (from: number, sag: number, lag = 0): (readonly [number, number])[] =>
  Array.from({ length: 25 }, (_, i) => {
    const s = i / 24;
    return [
      96 + (from - 96) * s - lag * Math.sin(Math.PI * s),
      70 + 4 * sag * s * (1 - s) + lag * 0.25 * Math.sin(2 * Math.PI * s),
    ] as const;
  });

export function LinksBlueprint(): ReactElement {
  return (
    <Sheet note="five waves, each quicker than the last to come and to go">
      <Frame x={40} y={52} w={56} h={36} r={6} i={0} />
      <Frame x={188} y={52} w={48} h={36} r={6} kind="con" i={1} />
      <Frame x={236} y={52} w={48} h={36} r={6} i={2} />
      <Curve points={thread(188, 30)} kind="con" i={3} />
      <Curve points={thread(236, 24, 26)} kind="key" i={5} />
      <Fill d="M142 104 a3 3 0 1 0 .01 0 z" tone="key" i={7} />
      <Arrow a={[204, 40]} b={[250, 40]} kind="key" i={6} />
      <Dim a={[142, 70]} b={[142, 100]} label="sag" side={-1} offset={0} i={12} />
      <Label at={[168, 118]} small>
        left behind, for now
      </Label>
    </Sheet>
  );
}
