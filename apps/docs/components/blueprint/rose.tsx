import type { ReactElement } from "react";
import { Arrow, Curve, Dim, Fill, Frame, Handles, Label, Line, Sheet } from "./kit";

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const C: [number, number] = [100, 98];
const STEPS = [0.15, 0.35, 0.6, 0.85];

export function RoseBlueprint(): ReactElement {
  const spiral: [number, number][] = [];
  for (let k = 0; k * 0.02 <= 15 * Math.PI; k++) {
    const th = k * 0.02;
    const m = (3.6 * th) % (2 * Math.PI);
    const cup = 1 - Math.pow(1 - m / Math.PI, 4) / 2;
    const r = 62 * Math.exp(-th / (8 * Math.PI)) * cup;
    spiral.push([C[0] + r * Math.cos(th), C[1] + r * Math.sin(th)]);
  }
  const rand = mulberry32(7);
  const cells: ReactElement[] = [];
  for (let c = 0; c < 12; c++) {
    for (let r = 0; r < 16; r++) {
      const cx = 206 + 6 * c + 3,
        cy = 26 + 6 * r + 3;
      if (((cx - 242) / 26) ** 2 + ((cy - 64) / 28) ** 2 > 1) continue;
      const v = rand();
      if (v < 0.25) continue;
      const step = Math.min(3, Math.floor(((v - 0.25) / 0.75) * 4));
      cells.push(
        <g key={`${c},${r}`} opacity={STEPS[step]}>
          <Fill d={`M${206 + 6 * c} ${26 + 6 * r} h6 v6 h-6 z`} tone="line" i={7} />
        </g>,
      );
    }
  }
  return (
    <Sheet note="r = e^(−θ/8π) · cup(3.6θ) · depth-sorted · 64 shades">
      <Curve points={spiral} i={0} />
      {[0, 1, 2, 3].map((k) => {
        const a = (k * 2 * Math.PI) / 3.6;
        return <Line key={k} a={C} b={[C[0] + 66 * Math.cos(a), C[1] + 66 * Math.sin(a)]} kind="con" i={2} />;
      })}
      <Label at={[100, 172]} anchor="middle" small>
        3.6 petals / turn
      </Label>
      <Arrow a={[40, 30]} b={[62, 48]} i={24} />
      <Label at={[36, 26]} small>
        light
      </Label>

      <Frame x={206} y={26} w={72} h={96} i={5} />
      <Handles x={206} y={26} w={72} h={96} />
      {Array.from({ length: 11 }, (_, k) => (
        <Line key={`v${k}`} a={[206 + 6 * (k + 1), 26]} b={[206 + 6 * (k + 1), 122]} kind="grid" i={6} />
      ))}
      {Array.from({ length: 15 }, (_, k) => (
        <Line key={`h${k}`} a={[206, 26 + 6 * (k + 1)]} b={[278, 26 + 6 * (k + 1)]} kind="grid" i={6} />
      ))}
      {cells}
      <Dim a={[206, 26]} b={[278, 26]} label="108" />
      <Dim a={[278, 26]} b={[278, 122]} label="144" i={21} />
    </Sheet>
  );
}
