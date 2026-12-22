import type { ReactElement } from "react";
import { Dim, Fill, Frame, Handles, Label, Line, Sheet } from "./kit";

const MARKS = [36, 72, 84, 96, 120, 152];
const BARS = [46, 40, 30, 28, 52, 36];
const SECTIONS = [22, 58, 118, 150];
const SUBS = [78, 96];
const HEADINGS = [22, 58, 78, 96, 118, 150];
const PAIRS: [number, number][] = [
  [22, 36],
  [58, 72],
  [78, 84],
  [96, 96],
  [118, 120],
  [150, 152],
];
const rect = (x: number, y: number, w: number, h: number): string => `M${x} ${y} h${w} v${h} h${-w} z`;

export function ReadingLineBlueprint(): ReactElement {
  const rows: number[] = [];
  HEADINGS.forEach((h, k) => {
    const end = k + 1 < HEADINGS.length ? HEADINGS[k + 1] - 4 : 168;
    for (let y = h + 8; y <= end; y += 6) rows.push(y);
  });
  return (
    <Sheet note="pixel = lerp(mark a, mark b, t) · t = (line − a) / (b − a)">
      <Line a={[60, 24]} b={[60, 164]} i={0} />
      {[36, 72, 120, 152].map((y) => (
        <Frame key={y} x={57.5} y={y - 2.5} w={5} h={5} i={1} />
      ))}
      {SUBS.map((_, k) => (
        <Frame key={k} x={58.5} y={[84, 96][k] - 1.5} w={3} h={3} i={2} />
      ))}
      <Line a={[60, 24]} b={[60, 90]} kind="key" i={3} />
      <Fill d={rect(57, 87, 6, 6)} tone="key" i={4} />
      {[36, 72].map((y) => (
        <Fill key={y} d={rect(58.5, y - 1.5, 3, 3)} tone="line" i={5} />
      ))}
      <Fill d={rect(59.2, 82.7, 1.6, 1.6)} tone="line" i={5} />
      {MARKS.map((y, k) => (
        <Line key={y} a={[70, y]} b={[70 + BARS[k], y]} kind="grid" i={6} />
      ))}
      <Handles x={52} y={20} w={72} h={148} />

      <Frame x={176} y={16} w={112} h={156} kind="pad" i={7} />
      {SECTIONS.map((y) => (
        <Fill key={y} d={rect(184, y, 40, 3)} tone="line" i={8} />
      ))}
      {SUBS.map((y) => (
        <Fill key={y} d={rect(184, y, 28, 2)} tone="line" i={8} />
      ))}
      {rows.map((y) => (
        <Line key={y} a={[184, y]} b={[280, y]} kind="grid" i={8} />
      ))}
      {PAIRS.map(([h, m]) => (
        <Line key={h} a={[176, h]} b={[64, m]} kind="con" i={9} />
      ))}
      <Line a={[170, 88]} b={[296, 88]} kind="keydash" i={10} />
      <Label at={[296, 82]} anchor="end" small>
        offset 100px
      </Label>
      <Dim a={[288, 78]} b={[288, 96]} label="a → b" />
    </Sheet>
  );
}
