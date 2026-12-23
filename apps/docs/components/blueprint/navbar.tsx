import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Line, Sheet } from "./kit";

export function NavbarBlueprint(): ReactElement {
  return (
    <Sheet note="one sheet · moves and reshapes by its clip · 380 ms">
      <Frame x={20} y={24} w={280} h={30} r={15} i={0} />
      <Fill d="M34 36 h34 v6 h-34 z M214 36 h26 v6 h-26 z M270 34 h18 v10 h-18 z" i={2} />
      <Frame x={108} y={30} w={44} h={18} r={9} kind="key" i={3} />
      <Fill d="M118 37 h24 v4 h-24 z M168 37 h26 v4 h-26 z" tone="key" i={4} />
      <Frame x={60} y={66} w={142} h={88} r={11} i={5} />
      <Frame x={130} y={66} w={104} h={62} r={11} kind="con" i={7} />
      <Arrow a={[120, 110]} b={[166, 100]} kind="key" i={8} />
      <Line a={[130, 48]} b={[131, 66]} kind="keydash" i={9} />
      <Dim a={[60, 154]} b={[202, 154]} label="from" offset={-10} />
      <Dim a={[234, 66]} b={[234, 128]} label="to" offset={12} />
      <Label at={[268, 150]} small>
        gap covered
      </Label>
    </Sheet>
  );
}
