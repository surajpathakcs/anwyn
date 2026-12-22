import type { ReactElement } from "react";
import { Arrow, Dim, Frame, Handles, Label, Line, Sheet } from "./kit";

const WHEELS = [
  { x: 92, digits: ["7", "8", "9"], drop: 0 },
  { x: 142, digits: ["7", "8", "9"], drop: -9 },
  { x: 176, digits: ["3", "4", "5"], drop: 7 },
  { x: 210, digits: ["8", "9", "0"], drop: 0 },
] as const;

export function CounterBlueprint(): ReactElement {
  return (
    <Sheet note="9 to 0 rolls on, never back · each digit keeps its place">
      <Frame x={80} y={74} w={156} h={42} r={4} i={0} />
      {WHEELS.map(({ x, digits, drop }, i) => (
        <g key={x}>
          <Frame x={x - 13} y={34} w={26} h={122} r={3} kind="pad" i={i + 1} />
          {digits.map((digit, n) => (
            <text
              key={digit}
              x={x}
              y={95 + (n - 1) * 36 + drop}
              textAnchor="middle"
              dominantBaseline="central"
              className={`${n === 1 ? "bp-fill-key" : "bp-fill"} bp-fade`}
              style={{ fontSize: 26, fontFamily: "var(--font-geist-sans)", fontWeight: 500 }}
            >
              {digit}
            </text>
          ))}
        </g>
      ))}
      <Label at={[117, 104]} anchor="middle">
        ,
      </Label>
      <Handles x={80} y={74} w={156} h={42} />
      <Line a={[60, 95]} b={[256, 95]} kind="con" i={6} />
      <Arrow a={[262, 120]} b={[262, 72]} kind="key" i={8} />
      <Label at={[268, 96]} small>
        up
      </Label>
      <Dim a={[79, 156]} b={[105, 156]} label="1ch" side={-1} offset={10} />
    </Sheet>
  );
}
