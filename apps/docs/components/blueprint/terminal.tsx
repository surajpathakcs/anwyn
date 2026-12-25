import type { ReactElement } from "react";
import { Dim, Fill, Frame, Label, Line, Sheet } from "./kit";

/** Where the keys fall on the line of time: quick in a word, apart between two. */
const KEYS = [60, 67, 73, 95, 101, 109, 115, 121, 128, 152, 158, 166];

export function TerminalBlueprint(): ReactElement {
  return (
    <Sheet note="58 ms a key, a little more or less, by the words themselves">
      <Frame x={40} y={34} w={240} h={84} r={8} i={0} />
      <Label at={[54, 56]}>$</Label>
      <Fill d="M66 52 h22 v7 h-22 z M94 52 h44 v7 h-44 z M144 52 h20 v7 h-20 z" tone="line" i={2} />
      <Fill d="M167 49 h6 v13 h-6 z" tone="key" i={3} />
      <Frame x={54} y={72} w={150} h={7} r={1} kind="con" i={4} />
      <Frame x={54} y={86} w={104} h={7} r={1} kind="con" i={4} />
      <Dim a={[280, 34]} b={[280, 118]} label="from the start" offset={12} i={8} />
      <Line a={[54, 150]} b={[266, 150]} kind="grid" i={5} />
      {KEYS.map((x) => (
        <Line key={x} a={[x, 143]} b={[x, 150]} kind="key" i={6} />
      ))}
      <Line a={[214, 136]} b={[214, 150]} i={7} />
      <Label at={[219, 140]} small>
        printed
      </Label>
      <Label at={[140, 159]} anchor="middle" small i={9}>
        a breath
      </Label>
    </Sheet>
  );
}
