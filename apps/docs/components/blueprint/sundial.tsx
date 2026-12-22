import type { ReactElement } from "react";
import { Angle, Curve, Dim, Fill, Label, Leader, Line, Ring, Sheet, Ticks } from "./kit";

const C: [number, number] = [110, 96];

export function SundialBlueprint(): ReactElement {
  const q = (t: number): [number, number] => [
    (1 - t) * (1 - t) * 52 + 2 * (1 - t) * t * 110 + t * t * 168,
    (1 - t) * (1 - t) * 66 + 2 * (1 - t) * t * 26 + t * t * 66,
  ];
  const day: [number, number][] = [];
  for (let k = 0; k <= 20; k++) day.push(q(k / 20));
  return (
    <Sheet note="dir = az + 180° · length = h / tan(alt) · rise/set at −0.833°">
      <Ring c={C} r={66} i={0} />
      <Ring c={C} r={72} i={1} />
      <Ticks c={C} r={72} step={5} major={30} labels />
      <Label at={[110, 14]} anchor="middle">
        N
      </Label>
      <Curve points={day} kind="con" i={8} />
      {[0.1, 0.3, 0.5, 0.7, 0.9].map((t) => {
        const [x, y] = q(t);
        return (
          <circle
            key={t}
            cx={x}
            cy={y}
            r={1.4}
            className="bp-dot bp-fade"
            style={{ "--i": 9 } as React.CSSProperties}
          />
        );
      })}
      <Fill d="M 108.6 97.4 L 76 62 L 111.4 94.6 Z" tone="key" i={10} />
      <circle
        cx={C[0]}
        cy={C[1]}
        r={2.6}
        className="bp-fill-line bp-fade"
        style={{ "--i": 11 } as React.CSSProperties}
      />
      <Line a={C} b={[140.4, 126.4]} kind="con" i={12} />
      <Angle c={C} r={22} from={-90} to={45} label="az 135°" />
      <Leader from={[150, 40]} to={[86, 70]} label="shadow" />

      <Line a={[206, 150]} b={[304, 150]} i={13} />
      <Line a={[222, 150]} b={[222, 118]} i={14} />
      <Ring c={[184, 90]} r={5} i={15} />
      <Line a={[188.8, 95.6]} b={[269.4, 150]} kind="keydash" i={16} />
      <Line a={[222, 150]} b={[269.4, 150]} kind="key" i={17} />
      <Angle c={[269.4, 150]} r={14} from={180} to={214} label="alt" />
      <Dim a={[222, 150]} b={[222, 118]} label="h" offset={8} />
      <Dim a={[222, 150]} b={[269.4, 150]} label="h / tan alt" offset={9} side={-1} i={21} />
    </Sheet>
  );
}
