import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Handles, Label, Line, Sheet } from "./kit";

export function ResizableBlueprint(): ReactElement {
  return (
    <Sheet note="flex-grow 22 · 33 · 45 · held for 7 px at sizes that matter">
      <Frame x={40} y={34} w={240} h={116} r={8} i={0} />
      {/* The first pane at its smallest, where it was, and where it folds */}
      <Line a={[84, 34]} b={[84, 150]} kind="key" i={3} />
      <Line a={[108, 34]} b={[108, 150]} kind="con" i={2} />
      <Line a={[62, 34]} b={[62, 150]} kind="keydash" i={5} />
      <Fill d="M80 80 h8 v24 h-8 z" tone="key" i={4} />
      <Handles x={80} y={80} w={8} h={24} />
      <Fill d="M48 46 h24 v5 h-24 z M48 60 h28 v5 h-28 z M48 74 h20 v5 h-20 z" i={2} />
      {/* The second, the third, and the crossing */}
      <Line a={[178, 34]} b={[178, 150]} i={1} />
      <Line a={[178, 104]} b={[280, 104]} i={1} />
      <Fill d="M118 46 h46 v5 h-46 z M118 60 h38 v5 h-38 z M118 74 h42 v5 h-42 z" i={2} />
      <Fill d="M190 46 h54 v6 h-54 z M190 62 h76 v4 h-76 z M190 72 h70 v4 h-70 z M190 82 h48 v4 h-48 z" i={2} />
      <Frame x={170} y={96} w={16} h={16} r={8} kind="key" i={7} />
      <Arrow a={[178, 116]} b={[178, 132]} kind="key" i={8} />
      <Arrow a={[190, 112]} b={[204, 126]} kind="key" i={8} />
      <Label at={[208, 130]} small>
        both at once
      </Label>
      <Dim a={[40, 34]} b={[84, 34]} label="min" offset={10} />
      <Dim a={[40, 150]} b={[62, 150]} label="½" side={-1} offset={10} />
      <Label at={[70, 162]} small>
        folds here
      </Label>
      <Label at={[112, 26]} small>
        was here
      </Label>
    </Sheet>
  );
}
