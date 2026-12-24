import type { ReactElement } from "react";
import { Fill, Frame, Label, Leader, Line, Sheet } from "./kit";

export function MentionFieldBlueprint(): ReactElement {
  return (
    <Sheet note="one text, drawn twice in one place: to be read, and to be measured">
      <Frame x={30} y={34} w={260} h={64} r={12} i={0} />
      <Fill d="M46 44 h50 v4 h-50 z" i={2} />
      <Fill d="M46 63 h38 v6 h-38 z" i={3} />
      <Frame x={89} y={56} w={62} h={20} r={4} kind="key" i={6} />
      <Fill d="M92 63 h56 v6 h-56 z" tone="key" i={4} />
      <Fill d="M158 63 h22 v6 h-22 z" i={4} />
      <Fill d="M186 62 h8 v8 h-8 z" tone="line" i={5} />
      <Fill d="M197 63 h14 v6 h-14 z" i={5} />
      <Line a={[215, 57]} b={[215, 75]} i={7} />
      <Line a={[186, 72]} b={[186, 112]} kind="con" i={8} />
      <Frame x={186} y={86} w={92} h={78} r={10} i={9} />
      <Fill d="M190 90 h84 v20 h-84 z" tone="soft" i={11} />
      <Fill d="M197 97 h40 v6 h-40 z" i={12} />
      <Fill d="M197 121 h34 v6 h-34 z" i={13} />
      <Fill d="M197 145 h46 v6 h-46 z" i={14} />
      <Leader from={[60, 120]} to={[108, 73]} label="goes as one" anchor="middle" i={18} />
      <Label at={[176, 134]} anchor="end" small>
        the list hangs
      </Label>
      <Label at={[176, 146]} anchor="end" small>
        from its letter
      </Label>
    </Sheet>
  );
}
