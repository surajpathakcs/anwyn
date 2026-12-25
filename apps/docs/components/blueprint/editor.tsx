import type { ReactElement } from "react";
import { Fill, Frame, Label, Leader, Line, Sheet } from "./kit";

export function EditorBlueprint(): ReactElement {
  return (
    <Sheet note="all sorts go in, and only a few things come out">
      <Frame x={22} y={30} w={92} h={120} r={4} kind="con" i={0} />
      <Fill d="M32 42 h54 v9 h-54 z" tone="line" i={1} />
      <Fill d="M32 60 h70 v4 h-70 z" i={2} />
      <Fill d="M32 70 h40 v6 h-40 z" tone="soft" i={3} />
      <Fill d="M76 69 h26 v8 h-26 z" i={3} />
      <Fill d="M40 86 h52 v5 h-52 z" i={4} />
      <Fill d="M46 98 h34 v4 h-34 z" tone="line" i={5} />
      <Frame x={32} y={110} w={70} h={30} r={2} kind="con" i={6} />
      <Line a={[134, 24]} b={[134, 158]} kind="key" i={8} />
      <Line a={[140, 24]} b={[140, 158]} kind="keydash" i={9} />
      <Line a={[116, 62]} b={[130, 62]} kind="con" i={7} />
      <Line a={[116, 92]} b={[130, 92]} kind="con" i={7} />
      <Line a={[116, 125]} b={[130, 125]} kind="con" i={7} />
      <Frame x={164} y={30} w={134} h={120} r={12} i={10} />
      <Line a={[164, 54]} b={[298, 54]} kind="dim" i={11} />
      <Fill d="M174 39 h8 v8 h-8 z M188 39 h8 v8 h-8 z M208 39 h8 v8 h-8 z M222 39 h8 v8 h-8 z" i={12} />
      <Fill d="M236 39 h8 v8 h-8 z" tone="key" i={13} />
      <Fill d="M176 64 h58 v8 h-58 z" tone="line" i={14} />
      <Fill d="M176 82 h96 v5 h-96 z" i={15} />
      <Fill d="M176 94 h44 v5 h-44 z" tone="key" i={16} />
      <Fill d="M224 94 h40 v5 h-40 z" i={16} />
      <Fill d="M178 109 h4 v4 h-4 z M190 109 h52 v5 h-52 z" i={17} />
      <Fill d="M178 122 h4 v4 h-4 z M190 122 h38 v5 h-38 z" i={18} />
      <Leader from={[150, 172]} to={[137, 156]} label="the sieve" i={22} />
      <Label at={[68, 166]} anchor="middle" small>
        from Word
      </Label>
      <Label at={[231, 166]} anchor="middle" small>
        what you keep
      </Label>
    </Sheet>
  );
}
