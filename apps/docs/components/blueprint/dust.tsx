import type { ReactElement } from "react";
import { Curve, Fill, Frame, Handles, Label, Line, Ring, Sheet, Spring } from "./kit";

const sq = (x: number, y: number, s: number): string => `M${x} ${y} h${s} v${s} h${-s} z`;
const SHADED: [number, number][] = [
  [1, 11],
  [2, 11],
  [3, 10],
  [4, 10],
  [5, 9],
  [6, 9],
  [7, 10],
  [8, 11],
  [9, 12],
  [10, 12],
  [11, 11],
  [12, 10],
  [13, 10],
  [2, 12],
  [5, 12],
  [8, 13],
  [11, 13],
  [13, 12],
  [14, 11],
];
const MOVES: [[number, number], [number, number]][] = [
  [
    [92, 76],
    [70, 60],
  ],
  [
    [108, 76],
    [128, 54],
  ],
  [
    [116, 92],
    [140, 100],
  ],
  [
    [100, 100],
    [102, 124],
  ],
  [
    [84, 92],
    [60, 98],
  ],
  [
    [108, 108],
    [124, 126],
  ],
  [
    [92, 100],
    [78, 118],
  ],
  [
    [116, 76],
    [134, 70],
  ],
];

export function DustBlueprint(): ReactElement {
  const ret: [number, number][] = [];
  for (let k = 0; k <= 75; k++) {
    const t = k * 0.02;
    ret.push([210 + 62 * t, 136 - 22 * Math.exp(-3.15 * t) * Math.cos(6.33 * t)]);
  }
  const lines = Array.from({ length: 15 }, (_, k) => 24 + 8 * (k + 1));
  return (
    <Sheet note="cell 6px · gap 1px · ≤ 40k squares · imagedata, dirty rect only">
      <Frame x={24} y={24} w={128} h={128} i={0} />
      <Handles x={24} y={24} w={128} h={128} />
      {lines.map((p) => (
        <g key={p}>
          <Line a={[p, 24]} b={[p, 152]} kind="grid" i={1} />
          <Line a={[24, p]} b={[152, p]} kind="grid" i={1} />
        </g>
      ))}
      {SHADED.map(([c, r]) => (
        <Fill key={`${c},${r}`} d={sq(24 + 8 * c + 0.5, 24 + 8 * r + 0.5, 7)} i={2} />
      ))}
      {MOVES.map(([h], k) => (
        <Frame
          key={k}
          x={24 + 8 * Math.floor((h[0] - 24) / 8) + 0.5}
          y={24 + 8 * Math.floor((h[1] - 24) / 8) + 0.5}
          w={7}
          h={7}
          kind="grid"
          i={3}
        />
      ))}
      <Ring c={[100, 84]} r={28} kind="key" i={5} />
      <Line a={[97, 84]} b={[103, 84]} kind="dim" i={6} />
      <Line a={[100, 81]} b={[100, 87]} kind="dim" i={6} />
      <Line a={[100, 84]} b={[128, 84]} kind="dim" i={7} />
      <Label at={[114, 80]} anchor="middle" small>
        r
      </Label>
      {MOVES.map(([h, n], k) => (
        <g key={k}>
          <Line a={h} b={n} kind="con" i={10 + (k % 4)} />
          <Fill d={sq(n[0] - 2.5, n[1] - 2.5, 5)} tone="line" i={10 + (k % 4)} />
        </g>
      ))}

      <Frame x={212} y={52} w={8} h={8} i={14} />
      <Fill d={sq(271, 33, 6)} tone="line" i={15} />
      <Spring a={[220, 56]} b={[271, 36]} i={16} />
      <Label at={[210, 70]}>home</Label>
      <Label at={[280, 30]}>offset</Label>
      <Label at={[238, 30]} small>
        k 50/s²
      </Label>
      <Label at={[238, 76]} small>
        c 6.3/s
      </Label>
      <Line a={[210, 160]} b={[304, 160]} kind="dim" i={17} />
      <Line a={[210, 112]} b={[210, 160]} kind="dim" i={17} />
      <Label at={[304, 166]} anchor="end" small>
        1 s
      </Label>
      <Curve points={ret} kind="key" i={18} />
      <Line a={[210, 136]} b={[304, 136]} kind="con" i={19} />
    </Sheet>
  );
}
