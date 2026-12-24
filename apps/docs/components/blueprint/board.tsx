import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Sheet } from "./kit";

export function BoardBlueprint(): ReactElement {
  return (
    <Sheet note="measured once on lifting · the others move by one card's height">
      <Frame x={30} y={24} w={116} h={140} r={10} i={0} />
      <Frame x={174} y={24} w={116} h={140} r={10} i={1} />
      <Fill d="M40 34 h36 v4 h-36 z M184 34 h36 v4 h-36 z" i={2} />
      <Frame x={38} y={46} w={100} h={28} r={7} i={3} />
      <Frame x={38} y={80} w={100} h={28} r={7} kind="con" i={4} />
      <Frame x={182} y={46} w={100} h={28} r={7} i={5} />
      <Frame x={182} y={80} w={100} h={28} r={7} kind="keydash" i={6} />
      <Frame x={182} y={114} w={100} h={28} r={7} i={7} />
      <Frame x={118} y={96} w={104} h={30} r={8} kind="key" i={8} />
      <Arrow a={[104, 94]} b={[128, 102]} kind="key" i={9} />
      <Dim a={[290, 80]} b={[290, 108]} label="room" offset={12} />
      <Label at={[118, 140]} small>
        in hand
      </Label>
    </Sheet>
  );
}
