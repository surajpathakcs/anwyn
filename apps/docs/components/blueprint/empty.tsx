import type { ReactElement } from "react";
import { Frame, Label, Leader, Line, Ring, Sheet } from "./kit";

export function EmptyBlueprint(): ReactElement {
  return (
    <Sheet note="parts settle 110 ms apart · once">
      {[22, 48].map((y, i) => (
        <g key={y}>
          <Frame x={104} y={y} w={112} h={20} r={6} i={i} />
          <Ring c={[116, y + 10]} r={5} kind="key" i={i + 2} />
          <Line a={[128, y + 10]} b={[190, y + 10]} kind="con" i={i + 3} />
        </g>
      ))}
      <Frame x={104} y={74} w={112} h={20} r={6} kind="keydash" i={5} />
      <Label at={[160, 114]} anchor="middle">
        No stays yet
      </Label>
      <Line a={[122, 128]} b={[198, 128]} kind="con" i={7} />
      <Frame x={128} y={142} w={64} h={22} r={11} i={8} />
      <Leader from={[252, 60]} to={[216, 84]} label="yours next" i={9} />
      <Leader from={[64, 150]} to={[128, 153]} label="the way out" i={10} />
    </Sheet>
  );
}
