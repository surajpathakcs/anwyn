import type { ReactElement } from "react";
import { Dim, Fill, Frame, Label, Leader, Sheet } from "./kit";

const corner = (x: number, y: number) => (
  <>
    <Frame x={x} y={y} w={28} h={28} r={6} i={2} />
    <Frame x={x + 8} y={y + 8} w={12} h={12} r={3} kind="key" i={4} />
  </>
);

export function QrBlueprint(): ReactElement {
  return (
    <Sheet note="one path · versions 1 to 40 · read back at every level">
      <Frame x={90} y={16} w={140} h={140} r={8} kind="con" i={0} />
      <Frame x={106} y={32} w={108} h={108} kind="dim" i={1} />
      {corner(106, 32)}
      {corner(186, 32)}
      {corner(106, 112)}
      <Fill
        d="M142 36h8v8h-8zM158 44h16v8h-16zM110 72h8v16h-8zM126 80h8v8h-8zM190 72h16v8h-16zM198 96h8v16h-8zM142 120h16v8h-16zM174 112h8v8h-8zM190 128h16v8h-16z"
        i={5}
      />
      <Frame x={145} y={71} w={30} h={30} r={6} kind="key" i={7} />
      <Label at={[160, 88.5]} anchor="middle" small>
        picture
      </Label>
      <Leader from={[252, 60]} to={[214, 46]} label="found by these" i={9} />
      <Dim a={[90, 16]} b={[106, 16]} label="4" offset={-6} />
    </Sheet>
  );
}
