import type { ReactElement } from "react";
import { Arrow, Curve, Dim, Fill, Frame, Handles, Label, Leader, Line, Path, Ring, Sheet } from "./kit";

const TEXT_ROWS = [26, 32, 38, 44, 50, 56, 72, 78, 84, 90, 96, 102, 108, 124, 130, 136];

export function LetterBlueprint(): ReactElement {
  return (
    <Sheet note="t 0.88p · p = h / 2.88 · b folds first · seal opens with t">
      <Frame x={40} y={16} w={96} h={152} i={0} />
      <Handles x={40} y={16} w={96} h={152} />
      {TEXT_ROWS.map((y) => (
        <Line key={y} a={[50, y]} b={[y === 136 ? 100 : 126, y]} kind="grid" i={2} />
      ))}
      <Frame x={46} y={21} w={84} h={142} kind="pad" i={3} />
      <Line a={[40, 62.4]} b={[136, 62.4]} kind="con" i={4} />
      <Line a={[40, 115.2]} b={[136, 115.2]} kind="con" i={4} />
      <Dim a={[40, 16]} b={[40, 62.4]} label="t" side={-1} />
      <Dim a={[40, 62.4]} b={[40, 115.2]} label="p" side={-1} />
      <Dim a={[40, 115.2]} b={[40, 168]} label="p" side={-1} />
      <Label at={[88, 176]} anchor="middle">
        open
      </Label>

      <Frame x={184} y={30} w={96} h={52.8} i={5} />
      <Line a={[184, 76.4]} b={[280, 76.4]} i={6} />
      <Fill d="M184 76.4 H280 V82.8 H184 Z" i={7} />
      <Ring c={[232, 76.4]} r={7} kind="key" i={8} />
      <Curve
        kind="key"
        i={9}
        points={[
          [225, 76.9],
          [227.5, 75.6],
          [230, 77.2],
          [232.5, 75.7],
          [235, 77],
          [237.5, 75.8],
          [239, 76.4],
        ]}
      />
      <Dim a={[280, 30]} b={[280, 82.8]} label="p" offset={8} />
      <Dim a={[280, 30]} b={[280, 76.4]} label="0.88p" offset={18} />
      <Leader from={[250, 100]} to={[236, 80]} label="seal on t's edge" />

      <Line a={[184, 152]} b={[280, 152]} i={10} />
      <Path d="M280 152 A2 2 0 0 0 280 148" i={11} />
      <Line a={[280, 148]} b={[184, 148]} i={11} />
      <Path d="M184 152 A6 6 0 0 1 184 140" i={12} />
      <Line a={[184, 140]} b={[268.5, 140]} i={12} />
      <Fill d="M266 139 h5 v10 h-5 z" tone="key" i={13} />
      <Label at={[226, 136]} anchor="middle" small>
        t
      </Label>
      <Label at={[226, 144.5]} anchor="middle" small>
        b
      </Label>
      <Label at={[226, 157]} anchor="middle" small>
        m
      </Label>
      <Label at={[232, 168]} anchor="middle" small>
        side
      </Label>
      <Arrow a={[140, 60]} b={[176, 52]} i={24} />
      <Label at={[158, 48]} anchor="middle" small>
        fold
      </Label>
    </Sheet>
  );
}
