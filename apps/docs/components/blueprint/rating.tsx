import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Path, Ring, Sheet } from "./kit";

const r2 = (n: number): number => Math.round(n * 100) / 100;

/** A star about (x, y), its points `r` out. */
function star(x: number, y: number, r: number): string {
  const points = Array.from({ length: 10 }, (_, i) => {
    const out = i % 2 ? r * 0.46 : r;
    const turn = (i * Math.PI) / 5;
    return `${r2(x + out * Math.sin(turn))} ${r2(y - out * Math.cos(turn))}`;
  });
  return `M${points.join(" L")} Z`;
}

export function RatingBlueprint(): ReactElement {
  const at = (i: number): number => 60 + i * 50;
  return (
    <Sheet note="the colour runs along the row · 260 ms">
      <Frame x={at(0) - 25} y={65} w={250} h={50} kind="con" i={0} />
      {[0, 1, 2, 3].map((i) => (
        <Fill key={i} d={star(at(i), 92, i === 3 ? 21 : 18)} tone="soft" i={4 + i} />
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <Path key={i} d={star(at(i), 92, i === 3 ? 21 : 18)} kind={i === 3 ? "key" : "obj"} i={1 + i} />
      ))}
      <Ring c={[at(1), 138]} r={2} kind="dim" i={9} />
      <Arrow a={[at(1) + 6, 138]} b={[at(3) - 6, 138]} kind="key" i={10} />
      <Ring c={[at(3), 138]} r={4} kind="key" i={11} />
      <Dim a={[at(0) - 25, 65]} b={[at(0) + 25, 65]} label="44 px" offset={12} />
      <Label at={[at(3), 154]} anchor="middle" small>
        let go here
      </Label>
      <Label at={[at(4), 154]} anchor="middle" small>
        an outline
      </Label>
    </Sheet>
  );
}
