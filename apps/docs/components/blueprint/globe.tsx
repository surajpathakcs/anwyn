import type { ReactElement } from "react";
import { Angle, Arrow, Curve, Dim, Label, Leader, Line, Ring, Sheet } from "./kit";

const C = [118, 96] as const;
const R = 62;

/** Half an ellipse through the poles: a meridian, as wide as it looks from the front. */
const meridian = (wide: number): [number, number][] =>
  Array.from({ length: 19 }, (_, i) => {
    const t = ((i * 10 - 90) * Math.PI) / 180;
    return [C[0] + wide * R * Math.cos(t), C[1] + R * Math.sin(t)];
  });

export function GlobeBlueprint(): ReactElement {
  return (
    <Sheet note="sun = f(utc) · dusk 0° to −6° · spring ω 4.2/s · glide 2.1/s">
      <Ring c={C} r={R} i={0} />
      {[-0.7, -0.35, 0.35, 0.7].map((wide, i) => (
        <Curve key={wide} points={meridian(wide)} kind="grid" i={2 + i} />
      ))}
      {[-31, 0, 31].map((y, i) => {
        const half = Math.sqrt(R * R - y * y);
        return <Line key={y} a={[C[0] - half, C[1] + y]} b={[C[0] + half, C[1] + y]} kind="grid" i={6 + i} />;
      })}
      <Line a={[C[0] - 26, C[1] - 56]} b={[C[0] + 26, C[1] + 56]} kind="key" i={10} />
      <Leader from={[40, 24]} to={[C[0] - 22, C[1] - 47]} label="dusk" />
      <Arrow a={[262, 28]} b={[C[0] + 58, C[1] - 27]} kind="key" i={12} />
      <Label at={[266, 24]}>sun</Label>
      <Angle c={C} r={24} from={-25} to={65} label="90°" i={14} />
      <Curve
        kind="con"
        i={16}
        points={[
          [84, 78],
          [96, 52],
          [122, 40],
          [146, 52],
          [156, 82],
        ]}
      />
      <Ring c={[84, 78]} r={3} kind="key" i={17} />
      <Ring c={[156, 82]} r={3} kind="key" i={17} />
      <Dim a={[C[0], C[1] + R]} b={[C[0] + R, C[1] + R]} label="r" offset={10} side={-1} />
      <Label at={[214, 110]} small>
        lat, lng → x, y, z
      </Label>
      <Label at={[214, 122]} small>
        z &lt; 0: behind
      </Label>
      <Label at={[214, 140]} small>
        day, clouds, lights, height
      </Label>
    </Sheet>
  );
}
