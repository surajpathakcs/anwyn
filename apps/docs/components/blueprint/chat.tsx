import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Line, Sheet } from "./kit";

export function ChatBlueprint(): ReactElement {
  return (
    <Sheet note="from the field to its place · 420 ms">
      <Frame x={70} y={14} w={180} h={156} r={8} kind="con" i={0} />
      <Fill d="M84 30 h92 v5 h-92 z M84 42 h68 v5 h-68 z" i={2} />
      <Frame x={146} y={60} w={90} h={22} r={11} kind="key" i={4} />
      <Fill d="M158 69 h60 v4 h-60 z" tone="key" i={5} />
      <Frame x={82} y={132} w={156} h={28} r={14} i={6} />
      <Frame x={212} y={136} w={20} h={20} r={8} i={7} />
      <Line a={[191, 136]} b={[191, 88]} kind="keydash" i={8} />
      <Arrow a={[191, 100]} b={[191, 86]} kind="key" i={9} />
      <Dim a={[250, 82]} b={[250, 132]} label="rise" offset={10} />
      <Label at={[92, 100]} small>
        word by word
      </Label>
    </Sheet>
  );
}
