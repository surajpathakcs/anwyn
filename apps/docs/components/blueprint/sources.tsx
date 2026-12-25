import type { ReactElement } from "react";
import { Dim, Fill, Frame, Label, Line, Ring, Sheet } from "./kit";

export function SourcesBlueprint(): ReactElement {
  return (
    <Sheet note="rests 120 ms, then opens">
      <Fill d="M56 26 h170 v5 h-170 z M56 40 h82 v5 h-82 z M162 40 h70 v5 h-70 z" i={1} />
      <Ring c={[150, 42]} r={7} kind="key" i={3} />
      <Frame x={92} y={62} w={132} h={48} r={8} kind="key" i={4} />
      <Fill d="M104 74 h60 v5 h-60 z" tone="key" i={5} />
      <Fill d="M104 88 h104 v4 h-104 z M104 97 h78 v4 h-78 z" tone="soft" i={6} />
      <Dim a={[224, 49]} b={[224, 62]} label="8" offset={12} />
      <Line a={[150, 110]} b={[150, 130]} kind="keydash" i={8} />
      <Frame x={56} y={130} w={208} h={26} r={7} i={9} />
      <Ring c={[70, 143]} r={6} kind="key" i={10} />
      <Fill d="M84 141 h92 v5 h-92 z" i={11} />
      <Label at={[238, 147]} small>
        lit
      </Label>
    </Sheet>
  );
}
