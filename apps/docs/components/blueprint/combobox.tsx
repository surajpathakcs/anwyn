import type { ReactElement } from "react";
import { Arrow, Fill, Frame, Label, Line, Sheet } from "./kit";

export function ComboboxBlueprint(): ReactElement {
  return (
    <Sheet note="the word leaves its row · 380 ms · the others glide in 320 ms">
      <Frame x={50} y={28} w={220} h={36} r={9} i={0} />
      <Frame x={60} y={36} w={58} h={20} r={5} i={2} />
      <Fill d="M68 44 h34 v4 h-34 z" i={3} />
      <Frame x={124} y={36} w={62} h={20} r={5} kind="key" i={6} />
      <Fill d="M132 44 h40 v4 h-40 z" tone="key" i={7} />
      <Frame x={50} y={70} w={220} h={96} r={9} kind="con" i={4} />
      <Fill d="M66 86 h46 v4 h-46 z M66 140 h52 v4 h-52 z" i={5} />
      <Frame x={55} y={102} w={210} h={24} r={5} kind="pad" i={5} />
      <Fill d="M132 112 h40 v4 h-40 z" tone="key" i={7} />
      <Line a={[152, 110]} b={[152, 62]} kind="keydash" i={8} />
      <Arrow a={[152, 74]} b={[152, 60]} kind="key" i={9} />
      <Label at={[288, 70]} small>
        6 px
      </Label>
      <Label at={[214, 50]} small>
        room made
      </Label>
    </Sheet>
  );
}
