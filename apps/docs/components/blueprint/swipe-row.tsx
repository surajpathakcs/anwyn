import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Line, Sheet } from "./kit";

export function SwipeRowBlueprint(): ReactElement {
  return (
    <Sheet note="6 px decides · past 55 % the outermost takes all">
      <Frame x={40} y={34} w={240} h={34} r={4} i={0} />
      <Fill d="M54 46 h60 v4 h-60 z M54 55 h104 v3 h-104 z" i={2} />
      <Frame x={40} y={94} w={240} h={34} r={4} kind="con" i={4} />
      <Frame x={40} y={94} w={144} h={34} r={4} i={5} />
      <Fill d="M54 106 h60 v4 h-60 z M54 115 h104 v3 h-104 z" i={6} />
      <Line a={[232, 94]} b={[232, 128]} i={8} />
      <Label at={[208, 111]} anchor="middle" small>
        later
      </Label>
      <Label at={[256, 111]} anchor="middle" small>
        delete
      </Label>
      <Arrow a={[184, 82]} b={[128, 82]} kind="key" i={10} />
      <Dim a={[280, 128]} b={[184, 128]} label="open" offset={10} side={-1} />
      <Line a={[148, 86]} b={[148, 164]} kind="keydash" i={14} />
      <Frame x={40} y={144} w={108} h={20} r={3} i={15} />
      <Frame x={148} y={144} w={132} h={20} r={3} kind="key" i={16} />
      <Label at={[214, 154]} anchor="middle" small>
        delete
      </Label>
      <Dim a={[148, 34]} b={[280, 34]} label="55 %" offset={8} />
    </Sheet>
  );
}
