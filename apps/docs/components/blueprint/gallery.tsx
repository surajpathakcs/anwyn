import type { ReactElement } from "react";
import { Arrow, Dim, Frame, Sheet } from "./kit";

export function GalleryBlueprint(): ReactElement {
  return (
    <Sheet note="full rows fit the wall · stayers travel · 560 ms">
      <Frame x={36} y={22} w={112} h={56} r={6} i={0} />
      <Frame x={154} y={22} w={46} h={56} r={6} i={1} />
      <Frame x={206} y={22} w={90} h={56} r={6} i={2} />
      <Frame x={36} y={84} w={82} h={62} r={6} i={3} />
      <Frame x={124} y={84} w={52} h={62} r={6} kind="key" i={4} />
      <Frame x={182} y={84} w={114} h={62} r={6} kind="con" i={5} />
      <Arrow a={[150, 115]} b={[177, 50]} kind="key" i={8} />
      <Dim a={[36, 22]} b={[36, 78]} label="one height" side={-1} />
      <Dim a={[36, 146]} b={[296, 146]} label="the wall" offset={10} side={-1} />
    </Sheet>
  );
}
