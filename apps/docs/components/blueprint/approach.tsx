import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Sheet } from "./kit";

export function ApproachBlueprint(): ReactElement {
  return (
    <Sheet note="only the opening grows · the photo settles from 1.15">
      <Frame x={16} y={56} w={84} h={70} r={4} kind="con" i={0} />
      <Frame x={36} y={76} w={44} h={30} r={5} kind="key" i={1} />
      <Fill d="M42 84 h32 v5 h-32 z M46 93 h24 v5 h-24 z" tone="line" i={3} />

      <Frame x={118} y={56} w={84} h={70} r={4} kind="con" i={4} />
      <Frame x={130} y={66} w={60} h={50} r={3} kind="key" i={5} />
      <Fill d="M121 84 h28 v5 h-28 z M173 93 h24 v5 h-24 z" tone="line" i={6} />
      <Arrow a={[138, 74]} b={[124, 62]} kind="key" i={7} />
      <Arrow a={[182, 108]} b={[196, 120]} kind="key" i={7} />

      <Frame x={220} y={56} w={84} h={70} kind="key" i={8} />
      <Fill d="M220 56 h84 v70 h-84 z" tone="soft" i={9} />
      <Fill d="M236 78 h52 v7 h-52 z M242 91 h40 v4 h-40 z M250 101 h24 v4 h-24 z" tone="line" i={10} />

      <Label at={[58, 142]} anchor="middle" small>
        in the page
      </Label>
      <Label at={[160, 142]} anchor="middle" small>
        opening
      </Label>
      <Label at={[262, 142]} anchor="middle" small>
        the words
      </Label>
      <Dim a={[16, 56]} b={[304, 56]} label="length: 1.5 windows of scrolling" offset={14} />
    </Sheet>
  );
}
