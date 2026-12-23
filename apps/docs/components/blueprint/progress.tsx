import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Line, Ring, Sheet, Spring } from "./kit";

const STEPS = [62, 128, 194, 260];

export function ProgressBlueprint(): ReactElement {
  return (
    <Sheet note="critically damped · never back, never past · tick, line, ring">
      <Frame x={40} y={52} w={240} h={10} r={5} i={0} />
      <Fill d="M45 52 h111 a5 5 0 0 1 0 10 h-111 a5 5 0 0 1 0 -10 z" tone="key" i={2} />
      <Spring a={[161, 57]} b={[226, 57]} i={6} />
      <Line a={[226, 42]} b={[226, 72]} kind="keydash" i={8} />
      <Label at={[226, 34]} anchor="middle" small>
        value
      </Label>
      <Dim a={[40, 52]} b={[161, 52]} label="shown" offset={14} />
      <Ring c={[STEPS[0], 130]} r={11} i={10} />
      <Line a={[57, 130]} b={[61, 134]} kind="key" i={11} />
      <Line a={[61, 134]} b={[68, 126]} kind="key" i={11} />
      <Line a={[76, 130]} b={[114, 130]} kind="key" i={12} />
      <Ring c={[STEPS[1], 130]} r={11} kind="key" i={14} />
      <Arrow a={[128, 112]} b={[140, 120]} kind="key" i={16} />
      <Line a={[142, 130]} b={[180, 130]} kind="con" i={17} />
      <Ring c={[STEPS[2], 130]} r={11} kind="con" i={18} />
      <Line a={[208, 130]} b={[246, 130]} kind="con" i={19} />
      <Ring c={[STEPS[3], 130]} r={11} kind="con" i={20} />
      {STEPS.slice(1).map((x, i) => (
        <Label key={x} at={[x, 131]} anchor="middle" small>
          {i + 2}
        </Label>
      ))}
    </Sheet>
  );
}
