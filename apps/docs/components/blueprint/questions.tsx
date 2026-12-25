import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Line, Sheet } from "./kit";

export function QuestionsBlueprint(): ReactElement {
  return (
    <Sheet note="from one height to the next · 340 ms">
      <Frame x={76} y={16} w={168} h={104} r={12} kind="key" i={0} />
      <Fill d="M90 32 h92 v5 h-92 z" i={1} />
      <Frame x={88} y={48} w={14} h={14} r={4} i={2} />
      <Frame x={88} y={68} w={14} h={14} r={4} kind="key" i={3} />
      <Frame x={88} y={88} w={14} h={14} r={4} i={4} />
      <Fill d="M110 53 h70 v4 h-70 z M110 93 h54 v4 h-54 z" tone="soft" i={5} />
      <Fill d="M110 73 h84 v4 h-84 z" tone="key" i={5} />
      <Line a={[84, 152]} b={[236, 152]} kind="keydash" i={7} />
      <Arrow a={[160, 122]} b={[160, 150]} kind="key" i={8} />
      <Dim a={[244, 120]} b={[244, 152]} label="glide" offset={10} />
      <Label at={[92, 164]} small>
        1 to 9, then Enter
      </Label>
    </Sheet>
  );
}
