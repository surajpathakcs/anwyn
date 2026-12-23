import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Leader, Line, Ring, Sheet } from "./kit";

export function InputBlueprint(): ReactElement {
  return (
    <Sheet note="label to 0.75 · outline drawn from the pointer · 480 ms">
      <Frame x={40} y={58} w={240} h={56} r={14} i={0} />
      <Fill d="M56 82 h52 v8 h-52 z" i={2} />
      <Fill d="M56 67 h39 v6 h-39 z" tone="key" i={6} />
      <Arrow a={[116, 86]} b={[104, 73]} kind="key" i={7} />
      <Ring c={[196, 86]} r={2.5} kind="key" i={4} />
      <Ring c={[196, 86]} r={20} kind="keydash" i={5} />
      <Ring c={[196, 86]} r={40} kind="keydash" i={6} />
      <Line a={[168, 58]} b={[224, 58]} kind="key" i={8} />
      <Line a={[168, 114]} b={[224, 114]} kind="key" i={8} />
      <Leader from={[196, 86]} to={[236, 34]} label="where you touched" i={12} />
      <Dim a={[40, 58]} b={[40, 114]} label="3.5 em" offset={12} />
      <Fill d="M56 126 h112 v5 h-112 z" i={10} />
      <Line a={[40, 118]} b={[280, 118]} kind="dim" i={10} />
      <Line a={[40, 139]} b={[280, 139]} kind="dim" i={10} />
      <Label at={[56, 156]} small>
        hint or error, one place
      </Label>
    </Sheet>
  );
}
