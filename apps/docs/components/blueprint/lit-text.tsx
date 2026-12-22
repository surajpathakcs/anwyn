import type { ReactElement } from "react";
import { Fill, Frame, Handles, Label, Line, Sheet } from "./kit";

const ROWS = [
  [22, 14, 30, 18, 20],
  [16, 26, 12, 24, 22],
  [30, 10, 18, 28, 14],
  [20, 24, 16, 26],
  [12, 28, 22, 18, 20],
  [26, 18, 30],
];
const RAMP = [0.72, 0.48, 0.26];
const rect = (x: number, y: number, w: number, h: number): string => `M${x} ${y} h${w} v${h} h${-w} z`;

export function LitTextBlueprint(): ReactElement {
  let n = 0;
  const words = ROWS.flatMap((row, r) => {
    let x = 44;
    return row.map((w) => {
      const idx = n++;
      const d = rect(x, 66 + 12 * r, w, 6);
      x += w + 4;
      if (idx < 9) return <Fill key={idx} d={d} tone="line" i={2} />;
      if (idx < 12)
        return (
          <g key={idx} opacity={RAMP[idx - 9]}>
            <Fill d={d} tone="line" i={3} />
          </g>
        );
      return <Fill key={idx} d={d} i={4} />;
    });
  });
  return (
    <Sheet note="p = (start − top) / (start − end + height) · words fade in threes">
      <Frame x={24} y={16} w={164} h={156} i={0} />
      <Frame x={40} y={60} w={132} h={72} kind="pad" i={1} />
      <Handles x={40} y={60} w={132} h={72} />
      {words}
      <Line a={[24, 148.6]} b={[188, 148.6]} kind="con" i={5} />
      <Line a={[24, 86.2]} b={[188, 86.2]} kind="con" i={6} />
      <Label at={[192, 148.6]} small>
        start 0.85
      </Label>
      <Label at={[192, 86.2]} small>
        end 0.45
      </Label>

      <Line a={[250, 30]} b={[250, 160]} kind="dim" i={10} />
      <Line a={[250, 160]} b={[250, 105.4]} kind="key" i={11} />
      <Label at={[256, 105.4]}>p 0.42</Label>
      <Label at={[236, 30]} anchor="end" small>
        1
      </Label>
      <Label at={[236, 160]} anchor="end" small>
        0
      </Label>
      {RAMP.map((o, k) => (
        <g key={o} opacity={o}>
          <Fill d={rect(276, 60 + 12 * k, 6, 6)} tone="line" i={12} />
        </g>
      ))}
      <Label at={[286, 72]} small>
        spread 3
      </Label>
    </Sheet>
  );
}
