import type { ReactElement } from "react";
import { Dim, Frame, Handles, Label, Leader, Line, Ring, Sheet } from "./kit";
import type { Kind } from "./kit";

const LAYERS: [number, number, Kind][] = [
  [44, 70, "obj"],
  [56, 60, "pad"],
  [68, 50, "con"],
  [80, 40, "con"],
  [92, 30, "obj"],
];
const LEADERS: [string, [number, number], number][] = [
  ["bg", [108, 115], 150],
  ["face · your content", [120, 105], 136],
  ["sheen", [132, 95], 122],
  ["foil · color-dodge", [144, 85], 108],
  ["glare · overlay", [156, 75], 94],
];

export function HoloCardBlueprint(): ReactElement {
  return (
    <Sheet note="tilt ≤ 11° · foil and glare follow the pointer · sized in em">
      {LAYERS.map(([x, y, kind], k) => (
        <Frame key={k} x={x} y={y} w={64} h={90} r={5} kind={kind} i={k} />
      ))}
      <Handles x={92} y={30} w={64} h={90} />
      {[0, 1, 2, 3].map((k) => (
        <Line key={k} a={[84 + 8 * k, 120]} b={[104 + 8 * k, 76]} kind="grid" i={5} />
      ))}
      <Line a={[128, 62]} b={[136, 62]} kind="dim" i={6} />
      <Line a={[132, 58]} b={[132, 66]} kind="dim" i={6} />
      <Ring c={[132, 62]} r={12} kind="keydash" i={7} />
      {LEADERS.map(([label, to, y]) => (
        <Leader key={label} from={[214, y]} to={to} label={label} />
      ))}
      <Dim a={[92, 30]} b={[156, 30]} label="25em" />
      <Dim a={[156, 30]} b={[156, 120]} label="35em" i={21} />
      <Label at={[132, 50]} anchor="middle" small>
        mx 62% · my 40%
      </Label>
    </Sheet>
  );
}
