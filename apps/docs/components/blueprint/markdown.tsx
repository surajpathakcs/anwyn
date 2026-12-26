import type { ReactElement } from "react";
import { Fill, Frame, Label, Line, Sheet } from "./kit";

export function MarkdownBlueprint(): ReactElement {
  return (
    <Sheet note="what has come so far · what is shown">
      <Frame x={28} y={30} w={112} h={116} r={9} i={0} />
      <Label at={[84, 58]} small>
        **two roo
      </Label>
      <Label at={[84, 88]} small>
        | a | b |
      </Label>
      <Label at={[84, 118]} small>
        [the do
      </Label>
      <Line a={[150, 88]} b={[172, 88]} kind="key" i={3} />
      <Line a={[166, 83]} b={[172, 88]} kind="key" i={4} />
      <Line a={[166, 93]} b={[172, 88]} kind="key" i={4} />
      <Frame x={182} y={30} w={112} h={116} r={9} i={2} />
      <Fill d="M200 52 h40 v7 h-40 z" tone="key" i={5} />
      <Line a={[200, 80]} b={[276, 80]} kind="dim" i={6} />
      <Line a={[200, 98]} b={[276, 98]} kind="dim" i={6} />
      <Line a={[238, 80]} b={[238, 98]} kind="dim" i={6} />
      <Fill d="M200 114 h34 v5 h-34 z" i={7} />
      <Line a={[200, 123]} b={[234, 123]} i={8} />
    </Sheet>
  );
}
