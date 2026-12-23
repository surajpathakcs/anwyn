import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Line, Path, Sheet } from "./kit";

export function AccordionBlueprint(): ReactElement {
  return (
    <Sheet note="0fr to 1fr · words 6px behind the edge · title stays put">
      <Line a={[56, 30]} b={[264, 30]} kind="dim" i={0} />
      <Fill d="M56 42 h72 v5 h-72 z" i={1} />
      <Path d="M250 44.5 h10" i={2} />
      <Path d="M255 39.5 v10" i={2} />
      <Line a={[56, 60]} b={[264, 60]} kind="dim" i={3} />
      <Fill d="M56 72 h96 v5 h-96 z" tone="line" i={4} />
      <Path d="M250 74.5 h10" kind="key" i={5} />
      <Frame x={56} y={86} w={180} h={48} kind="con" i={6} />
      <Fill d="M62 94 h150 v4 h-150 z M62 106 h162 v4 h-162 z M62 118 h104 v4 h-104 z" i={8} />
      <Line a={[56, 134]} b={[264, 134]} kind="key" i={9} />
      <Arrow a={[250, 92]} b={[250, 128]} kind="key" i={10} />
      <Line a={[56, 164]} b={[264, 164]} kind="dim" i={11} />
      <Fill d="M56 146 h60 v5 h-60 z" i={12} />
      <Path d="M250 148.5 h10" i={13} />
      <Path d="M255 143.5 v10" i={13} />
      <Dim a={[56, 134]} b={[56, 86]} label="rows" offset={14} side={-1} />
    </Sheet>
  );
}
