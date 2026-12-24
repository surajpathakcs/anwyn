import type { ReactElement } from "react";
import { Dim, Fill, Frame, Label, Line, Sheet } from "./kit";

const cell = (x: number, y: number): string => `M${x} ${y} h8 v8 h-8 z`;
const weeks = Array.from({ length: 16 }, (_, week) => week);
const days = Array.from({ length: 7 }, (_, day) => day);

export function ActivityBlueprint(): ReactElement {
  return (
    <Sheet note="one delay a week · one label, moved by one engine">
      {weeks.map((w) =>
        days.map((d) => <Frame key={`${w}-${d}`} x={60 + w * 11} y={70 + d * 11} w={8} h={8} r={2} kind="con" i={w} />),
      )}
      {weeks.flatMap((w) =>
        days
          .filter((d) => (w * 5 + d * 3) % 7 < 3)
          .map((d) => (
            <Fill key={`${w}-${d}`} d={cell(60 + w * 11, 70 + d * 11)} tone={(w + d) % 3 ? "soft" : "key"} i={w + 2} />
          )),
      )}
      <Label at={[60, 61]} small>
        Jan
      </Label>
      <Label at={[115, 61]} small>
        Feb
      </Label>
      <Label at={[159, 61]} small>
        Mar
      </Label>
      {["Mon", "Wed", "Fri"].map((name, i) => (
        <Label key={name} at={[54, 85 + i * 22]} anchor="end" small>
          {name}
        </Label>
      ))}
      <Frame x={190} y={26} w={100} h={18} r={5} kind="key" i={20} />
      <Label at={[240, 35]} anchor="middle">
        3 walks, 4 March
      </Label>
      <Frame x={191} y={91} w={10} h={10} r={3} kind="key" i={20} />
      <Line a={[196, 44]} b={[196, 91]} kind="keydash" i={21} />
      <Dim a={[60, 147]} b={[234, 147]} label="900 ms" side={-1} />
      {["fill", "soft", "soft", "key", "line"].map((tone, i) => (
        <Fill key={i} d={cell(248 + i * 11, 136)} tone={tone as "fill" | "soft" | "key" | "line"} i={24 + i} />
      ))}
      <Label at={[248, 128]} small>
        five shades
      </Label>
    </Sheet>
  );
}
