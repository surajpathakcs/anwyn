import type { ReactElement } from "react";
import { Curve, Dim, Fill, Frame, Label, Line, Sheet } from "./kit";

/** The strip as the piece bends it, in the sheet's own units: flat for 70 from the middle, then round. */
const TURN = 1.3;
const REACH = 66;
const FLAT = 70;
const seen = (at: number): readonly [x: number, scale: number] => {
  const turn = Math.min(TURN, Math.max(0, (Math.abs(at) - FLAT) / (REACH / Math.sin(TURN))));
  const x = Math.min(Math.abs(at), FLAT) + (REACH / Math.sin(TURN)) * Math.sin(turn);
  return [Math.sign(at) * x, 1 + 0.36 * (1 - Math.cos(turn))];
};
const edge = (from: number, to: number, side: 1 | -1) =>
  Array.from({ length: 17 }, (_, i) => {
    const [x, scale] = seen(from + ((to - from) * i) / 16);
    return [160 + x, 84 + side * 42 * scale] as const;
  });
const END = FLAT + (REACH / Math.sin(TURN)) * TURN;

export function GlassCarouselBlueprint(): ReactElement {
  return (
    <Sheet note="flat in the middle · a cylinder at the sides · no bounce">
      <Frame x={24} y={18} w={272} h={132} kind="con" i={0} />
      <Frame x={124} y={42} w={72} h={84} r={3} kind="key" i={4} />
      {([-1, 1] as const).map((way) => (
        <g key={way}>
          <Curve points={edge(way * 42, way * 106, 1)} i={2} />
          <Curve points={edge(way * 42, way * 106, -1)} i={2} />
          <Curve points={edge(way * 112, way * END, 1)} i={3} />
          <Curve points={edge(way * 112, way * END, -1)} i={3} />
          {[42, 106, 112].map((at) => {
            const [x, scale] = seen(way * at);
            return <Line key={at} a={[160 + x, 84 - 42 * scale]} b={[160 + x, 84 + 42 * scale]} i={3} />;
          })}
          <Line a={[160 + way * FLAT, 24]} b={[160 + way * FLAT, 144]} kind="con" i={8} />
        </g>
      ))}
      <Fill d="M136 54 h48 v60 h-48 z" tone="soft" i={6} />
      <Label at={[160, 84]} anchor="middle" small>
        flat
      </Label>
      <Dim a={[230, 150]} b={[296, 150]} label="bend" side={-1} offset={9} />
    </Sheet>
  );
}
