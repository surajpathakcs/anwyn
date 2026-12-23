import type { ReactElement } from "react";
import { Arrow, Dim, Frame, Label, Ring, Sheet } from "./kit";

export function ThemeSwitchBlueprint(): ReactElement {
  return (
    <Sheet note="night opens from the switch · and closes on it">
      <Frame x={34} y={24} w={252} h={136} r={7} i={0} />
      <Ring c={[72, 48]} r={34} kind="con" i={3} />
      <Ring c={[72, 48]} r={72} kind="con" i={4} />
      <Ring c={[72, 48]} r={112} kind="con" i={5} />
      <Frame x={54} y={38} w={36} h={20} r={10} kind="key" i={6} />
      <Ring c={[80, 48]} r={7} kind="key" i={7} />
      <Arrow a={[72, 48]} b={[286, 160]} kind="keydash" i={8} />
      <Label at={[206, 104]} small>
        to the furthest corner
      </Label>
      <Dim a={[34, 160]} b={[286, 160]} label="the window" offset={12} />
    </Sheet>
  );
}
