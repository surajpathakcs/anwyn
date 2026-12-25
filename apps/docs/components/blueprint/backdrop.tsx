import type { ReactElement } from "react";
import { Angle, Curve, Dim, Fill, Label, Leader, Line, Ring, Sheet } from "./kit";

type Pt = [number, number];
/** The stem: v = c·u², turned to run down to the right. */
const stem = (u: number): Pt => [26 + u * 0.94, 34 + u * 0.3 + 0.0016 * u * u];

const leaf = (u: number, side: 1 | -1, long: number): string => {
  const [x, y] = stem(u);
  const turn = 0.36 + side * 0.86;
  const at = (a: number, b: number): string =>
    `${(x + a * Math.cos(turn) - b * Math.sin(turn)).toFixed(1)} ${(y + a * Math.sin(turn) + b * Math.cos(turn)).toFixed(1)}`;
  const w = long * 0.26;
  return `M${at(0, 0)}Q${at(long * 0.4, w)} ${at(long, 0)}Q${at(long * 0.4, -w)} ${at(0, 0)}Z`;
};

export function BackdropBlueprint(): ReactElement {
  return (
    <Sheet note="30 hz · 1 context · v = c·u² · penumbra 2.5–24px · text ≥ 4.5 : 1">
      {[18, 42, 66, 90, 114, 138].map((u, i) => (
        <g key={u}>
          <Fill d={leaf(u, i % 2 ? -1 : 1, 40 - i * 2.5)} tone={i % 3 ? "soft" : "line"} i={4 + i} />
        </g>
      ))}
      <Curve points={Array.from({ length: 17 }, (_, i) => stem(i * 10))} kind="key" i={0} />
      <Angle c={stem(42)} r={26} from={18} to={-28} label="φ" i={12} />
      <Leader from={[150, 28]} to={stem(114)} label="u" />

      <Line a={[296, 24]} b={[296, 160]} kind="obj" i={14} />
      <Label at={[292, 168]} anchor="end" small>
        wall
      </Label>
      <Ring c={[212, 92]} r={5} kind="key" i={15} />
      <Line a={[212, 87]} b={[296, 74]} kind="con" i={16} />
      <Line a={[212, 97]} b={[296, 110]} kind="con" i={16} />
      <Line a={[212, 87]} b={[296, 98]} kind="con" i={16} />
      <Line a={[212, 97]} b={[296, 86]} kind="con" i={16} />
      <Dim a={[212, 128]} b={[296, 128]} label="d" offset={8} side={1} />
    </Sheet>
  );
}
