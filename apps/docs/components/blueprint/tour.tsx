import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Leader, Sheet } from "./kit";

export function TourBlueprint(): ReactElement {
  return (
    <Sheet note="one light · a spring, about 450 ms · shade 55%">
      <Frame x={16} y={16} w={288} h={152} r={6} kind="con" i={0} />
      <Fill d="M28 30 h56 v10 h-56 z M236 30 h56 v10 h-56 z" i={2} />
      <Frame x={40} y={70} w={88} h={28} r={6} i={4} />
      <Frame x={32} y={62} w={104} h={44} r={14} kind="key" i={6} />
      <Dim a={[40, 62]} b={[40, 70]} label="8" offset={16} side={-1} />
      <Leader from={[150, 40]} to={[130, 65]} label="radius + 8" />
      <Frame x={184} y={60} w={104} h={80} r={8} i={8} />
      <Fill d="M194 72 h56 v7 h-56 z" tone="line" i={10} />
      <Fill d="M194 88 h82 v4 h-82 z M194 98 h66 v4 h-66 z" i={10} />
      <Fill d="M250 122 h28 v10 h-28 z" tone="key" i={11} />
      <Arrow a={[140, 84]} b={[180, 84]} kind="key" i={12} />
      <Dim a={[184, 140]} b={[288, 140]} label="20em" side={-1} />
      <Label at={[84, 130]} anchor="middle" small>
        the thing, lit
      </Label>
    </Sheet>
  );
}
