import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Handles, Label, Line, Ring, Sheet } from "./kit";

export function CommandMenuBlueprint(): ReactElement {
  return (
    <Sheet note="start 5 · word 4 · initials 3 · inside 2 · keyword 1">
      <Frame x={64} y={22} w={180} h={142} r={11} i={0} />
      <Line a={[64, 50]} b={[244, 50]} i={1} />
      <Ring c={[80, 35.5]} r={4.5} i={2} />
      <Line a={[83.4, 38.9]} b={[87, 42.5]} i={2} />
      <Label at={[96, 39]}>po</Label>
      <Line a={[109, 30]} b={[109, 42]} kind="key" i={3} />
      <Frame x={70} y={58} w={168} h={24} r={7} kind="key" i={5} />
      <Handles x={70} y={58} w={168} h={24} />
      <Fill d="M82 67.5 h12 v5 h-12 z" tone="key" i={6} />
      <Fill d="M96 67.5 h26 v5 h-26 z M82 93.5 h60 v5 h-60 z M82 119.5 h44 v5 h-44 z M82 145.5 h52 v5 h-52 z" i={6} />
      <Frame x={70} y={84} w={168} h={24} r={7} kind="con" i={7} />
      <Arrow a={[222, 72]} b={[222, 94]} kind="key" i={8} />
      <Dim a={[244, 58]} b={[244, 82]} label="row" offset={12} />
      <Dim a={[64, 164]} b={[64, 50]} label="fits" offset={12} />
    </Sheet>
  );
}
