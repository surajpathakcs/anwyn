import type { ReactElement } from "react";
import { Dim, Fill, Frame, Label, Line, Sheet } from "./kit";

export function DataTableBlueprint(): ReactElement {
  return (
    <Sheet note="only the rows in view are drawn · the rest are one gap above and one below">
      <Frame x={48} y={14} w={56} h={16} r={5} i={0} />
      <Frame x={110} y={14} w={34} h={16} r={5} kind="key" i={1} />
      <Frame x={48} y={38} w={224} h={112} r={9} i={2} />
      <Line a={[48, 56]} b={[272, 56]} kind="dim" i={3} />
      <Fill d="M60 45 h34 v5 h-34 z M140 45 h28 v5 h-28 z M230 45 h28 v5 h-28 z" i={4} />
      <Fill
        d="M60 66 h48 v5 h-48 z M60 86 h40 v5 h-40 z M60 106 h52 v5 h-52 z M60 126 h38 v5 h-38 z"
        tone="key"
        i={5}
      />
      <Fill
        d="M140 66 h24 v5 h-24 z M140 86 h30 v5 h-30 z M140 106 h22 v5 h-22 z M140 126 h28 v5 h-28 z M238 66 h20 v5 h-20 z M238 86 h20 v5 h-20 z M238 106 h20 v5 h-20 z M238 126 h20 v5 h-20 z"
        i={6}
      />
      <Dim a={[272, 58]} b={[272, 148]} label="drawn" offset={12} />
      <Label at={[127, 10]} small>
        a filter
      </Label>
    </Sheet>
  );
}
