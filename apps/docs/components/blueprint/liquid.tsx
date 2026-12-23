import type { ReactElement } from "react";
import { Arrow, Dim, Frame, Label, Path, Ring, Sheet } from "./kit";

const COLS = 13;
const ROWS = 7;
const HAND = [168, 92] as const;

/** A point of the sheet, dragged to the right near the hand. */
function at(col: number, row: number): string {
  const x = 40 + col * 20;
  const y = 32 + row * 20;
  const near = Math.exp(-((x - HAND[0]) ** 2 + (y - HAND[1]) ** 2) / 1500);
  return `${(x + 26 * near).toFixed(1)} ${(y - 9 * near).toFixed(1)}`;
}
const thread = (points: string[]): string => `M${points.join("L")}`;
const threads = [
  ...Array.from({ length: ROWS }, (_, row) => thread(Array.from({ length: COLS }, (__, col) => at(col, row)))),
  ...Array.from({ length: COLS }, (_, col) => thread(Array.from({ length: ROWS }, (__, row) => at(col, row)))),
];

export function LiquidBlueprint(): ReactElement {
  return (
    <Sheet note="a sheet of threads · dragged, held by its neighbours, pulled home">
      <Frame x={40} y={32} w={240} h={120} kind="con" i={0} />
      {threads.map((d, i) => (
        <Path key={d} d={d} kind="dim" i={1 + i * 0.3} />
      ))}
      <Ring c={HAND} r={39} kind="keydash" i={7} />
      <Arrow a={HAND} b={[196, 82]} kind="key" i={8} />
      <Dim a={[129, 152]} b={[207, 152]} label="the hand" offset={12} />
      <Label at={[62, 24]} small>
        at home
      </Label>
    </Sheet>
  );
}
