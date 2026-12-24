import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Handles, Label, Line, Sheet } from "./kit";

const CELL = 28;
const X = 34;
const at = (slot: number): number => X + slot * CELL;

function Row({ y, cells, i }: { y: number; cells: readonly string[]; i: number }): ReactElement {
  return (
    <>
      {cells.map((cell, slot) => (
        <Frame key={slot} x={at(slot) + 2} y={y + 2} w={CELL - 4} h={CELL - 4} r={5} kind="con" i={i + slot} />
      ))}
      <Frame x={at(4) + 2} y={y + 2} w={CELL - 4} h={CELL - 4} r={5} kind="key" i={i + 4} />
      {cells.map((cell, slot) => (
        <Label key={slot} at={[at(slot) + CELL / 2, y + CELL / 2 + 0.5]} anchor="middle" i={i + slot}>
          {cell}
        </Label>
      ))}
    </>
  );
}

export function PaginationBlueprint(): ReactElement {
  return (
    <Sheet note="always 7 cells between the arrows · each as wide as the longest number">
      <Row y={38} cells={["‹", "1", "…", "4", "5", "6", "…", "40", "›"]} i={0} />
      <Row y={104} cells={["‹", "1", "…", "5", "6", "7", "…", "40", "›"]} i={10} />
      <Handles x={at(4) + 2} y={40} w={CELL - 4} h={CELL - 4} />
      {/* The numbers move by one, the arrows by none */}
      <Arrow a={[at(5) + CELL / 2, 69]} b={[at(4) + CELL / 2 + 3, 101]} kind="key" i={20} />
      <Arrow a={[at(4) + CELL / 2, 69]} b={[at(3) + CELL / 2 + 3, 101]} i={20} />
      <Line a={[at(0) + CELL / 2, 68]} b={[at(0) + CELL / 2, 104]} kind="keydash" i={21} />
      <Line a={[at(8) + CELL / 2, 68]} b={[at(8) + CELL / 2, 104]} kind="keydash" i={21} />
      <Fill d={`M${at(8) + 11} 142 l3 -6 l3 6 z`} tone="key" i={22} />
      <Label at={[at(8) + CELL / 2, 150]} anchor="middle" small>
        Next stays
      </Label>
      <Dim a={[at(1), 38]} b={[at(8), 38]} label="never changes" offset={10} />
      <Dim a={[at(2), 132]} b={[at(3), 132]} label="type here" side={-1} offset={12} />
    </Sheet>
  );
}
