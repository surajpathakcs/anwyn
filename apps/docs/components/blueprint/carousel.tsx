import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Handles, Label, Line, Sheet } from "./kit";

export function CarouselBlueprint(): ReactElement {
  return (
    <Sheet note="native snap · thrown with its speed · neighbours 0.96, contents lag 6%">
      <Frame x={40} y={28} w={240} h={120} kind="con" i={0} />
      <Frame x={14} y={42} w={60} h={92} r={8} i={2} />
      <Frame x={86} y={38} w={148} h={100} r={10} kind="key" i={4} />
      <Frame x={246} y={42} w={60} h={92} r={8} i={2} />
      <Handles x={86} y={38} w={148} h={100} />
      <Line a={[160, 22]} b={[160, 152]} kind="con" i={8} />
      <Arrow a={[198, 88]} b={[122, 88]} kind="key" i={12} />
      <Label at={[160, 78]} anchor="middle" small>
        throw
      </Label>
      <Fill d="M128 161 h22 v5 h-22 z" tone="key" i={14} />
      <Fill d="M156 161 h6 v5 h-6 z M168 161 h6 v5 h-6 z M180 161 h6 v5 h-6 z" tone="line" i={15} />
      <Dim a={[86, 38]} b={[234, 38]} label="size" offset={14} />
      <Label at={[240, 32]} small>
        gap
      </Label>
    </Sheet>
  );
}
