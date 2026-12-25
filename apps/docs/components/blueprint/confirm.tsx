import type { ReactElement } from "react";
import { Arrow, Fill, Frame, Label, Sheet } from "./kit";

export function ConfirmBlueprint(): ReactElement {
  return (
    <Sheet note="grows from the press · 440 ms · goes back the way it came">
      <Frame x={36} y={140} w={64} h={26} r={13} i={0} />
      <Fill d="M52 151 h32 v5 h-32 z" i={1} />
      <Arrow a={[82, 132]} b={[112, 102]} kind="key" i={4} />
      <Frame x={112} y={30} w={172} h={108} r={14} i={5} />
      <Fill d="M128 48 h92 v7 h-92 z" i={7} />
      <Fill d="M128 66 h132 v5 h-132 z" tone="soft" i={8} />
      <Frame x={164} y={100} w={52} h={24} r={12} i={9} />
      <Frame x={222} y={100} w={48} h={24} r={12} kind="key" i={10} />
      <Label at={[190, 92]} small>
        no
      </Label>
      <Label at={[246, 92]} small>
        yes
      </Label>
    </Sheet>
  );
}
