import type { ReactElement } from "react";
import { Curve, Dim, Fill, Frame, Handles, Label, Line, Sheet } from "./kit";

const ease = (x: number): number => -(Math.cos(Math.PI * x) - 1) / 2;
function channel(delta: number, sigma: number): [number, number][] {
  const out: [number, number][] = [];
  for (let k = 0; k <= 100; k++) {
    const u = k / 100;
    const v = Math.min(1, Math.max(0, (u - delta) / sigma));
    out.push([160 + 140 * u, 140 - 96 * ease(v)]);
  }
  return out;
}

export function DevelopBlueprint(): ReactElement {
  return (
    <Sheet note="out = k·cᵞ + base·(1 − k) · per channel · 8s · 0.7s apart">
      <Frame x={30} y={26} w={88} h={107} r={1} i={0} />
      <Handles x={30} y={26} w={88} h={107} />
      <Frame x={34.5} y={32} w={79} h={79} i={1} />
      <Fill d="M34.5 32 H113.5 V111 H34.5 Z" i={2} />
      <Frame x={40} y={116} w={68} h={12} kind="pad" i={3} />
      <Label at={[74, 122]} anchor="middle" small>
        caption
      </Label>
      <Dim a={[30, 26]} b={[118, 26]} label="88" />
      <Dim a={[118, 26]} b={[118, 133]} label="107" i={21} />
      <Dim a={[34.5, 107]} b={[113.5, 107]} label="79" offset={10} i={22} />
      <Dim a={[118, 111]} b={[118, 133]} label="22" offset={18} i={23} />

      <Line a={[160, 140]} b={[300, 140]} kind="dim" i={10} />
      <Line a={[160, 140]} b={[160, 40]} kind="dim" i={10} />
      <Label at={[160, 147]} anchor="middle" small>
        0
      </Label>
      <Label at={[230, 147]} anchor="middle" small>
        4s
      </Label>
      <Label at={[300, 147]} anchor="middle" small>
        8s
      </Label>
      <Label at={[160, 34]} anchor="middle" small>
        k
      </Label>
      <Label at={[154, 44]} anchor="end" small>
        1
      </Label>
      <Curve points={channel(0, 0.55)} kind="key" i={11} />
      <Label at={[237, 38]} anchor="middle" small>
        b
      </Label>
      <Curve points={channel(0.1, 0.6)} kind="keydash" i={12} />
      <Label at={[258, 38]} anchor="middle" small>
        g
      </Label>
      <Curve points={channel(0.22, 0.68)} kind="con" i={13} />
      <Label at={[286, 38]} anchor="middle" small>
        r
      </Label>
      <Label at={[166, 56]} small>
        γ 2.2 → 1
      </Label>
    </Sheet>
  );
}
