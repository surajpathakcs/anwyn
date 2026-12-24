import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Line, Sheet } from "./kit";

export function PeekBlueprint(): ReactElement {
  return (
    <Sheet note="one strip · follows on a spring · leans 5° at most">
      <Line a={[24, 40]} b={[296, 40]} kind="dim" i={0} />
      <Line a={[24, 76]} b={[296, 76]} kind="dim" i={1} />
      <Line a={[24, 112]} b={[296, 112]} kind="dim" i={2} />
      <Line a={[24, 148]} b={[296, 148]} kind="dim" i={3} />
      <Fill d="M28 54 h64 v8 h-64 z M28 126 h56 v8 h-56 z" i={4} />
      <Fill d="M36 90 h72 v8 h-72 z" tone="line" i={4} />
      <Frame x={176} y={16} w={76} h={54} r={4} kind="con" i={6} />
      <Frame x={176} y={70} w={76} h={72} r={6} kind="key" i={8} />
      <Frame x={176} y={142} w={76} h={32} r={4} kind="con" i={10} />
      <Fill d="M134 92 l12 10 h-7 l-4 7 z" tone="key" i={12} />
      <Dim a={[146, 94]} b={[176, 94]} label="1.5em" />
      <Arrow a={[266, 122]} b={[266, 82]} kind="key" i={13} />
      <Label at={[266, 130]} anchor="middle" small>
        strip
      </Label>
    </Sheet>
  );
}
