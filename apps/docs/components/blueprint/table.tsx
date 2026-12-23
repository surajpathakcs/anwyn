import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Line, Sheet } from "./kit";

export function TableBlueprint(): ReactElement {
  return (
    <Sheet note="rows travel to their places · chosen neighbours share a band · 420 ms">
      <Frame x={48} y={20} w={224} h={140} r={9} i={0} />
      <Line a={[48, 46]} b={[272, 46]} kind="dim" i={1} />
      <Fill d="M62 31 h38 v5 h-38 z M226 31 h30 v5 h-30 z" i={2} />
      <Frame x={54} y={52} w={212} h={48} r={9} kind="key" i={3} />
      <Fill
        d="M62 61 h52 v5 h-52 z M62 85 h44 v5 h-44 z M236 61 h20 v5 h-20 z M236 85 h20 v5 h-20 z"
        tone="key"
        i={4}
      />
      <Fill d="M62 115 h48 v5 h-48 z M62 139 h56 v5 h-56 z M236 115 h20 v5 h-20 z M236 139 h20 v5 h-20 z" i={5} />
      <Arrow a={[160, 141]} b={[160, 119]} kind="key" i={6} />
      <Arrow a={[178, 116]} b={[178, 138]} kind="key" i={7} />
      <Dim a={[272, 52]} b={[272, 100]} label="one band" offset={12} />
      <Label at={[244, 26]} small>
        sorted
      </Label>
    </Sheet>
  );
}
