import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Handles, Label, Path, Ring, Sheet } from "./kit";

export function ToastBlueprint(): ReactElement {
  return (
    <Sheet note="time stands still while spread · newest in front">
      <Path d="M44 96 V84 a9 9 0 0 1 9 -9 H119 a9 9 0 0 1 9 9 V96" i={0} />
      <Path d="M37 107 V95 a9 9 0 0 1 9 -9 H126 a9 9 0 0 1 9 9 V107" i={2} />
      <Frame x={30} y={97} w={112} h={34} r={9} kind="key" i={4} />
      <Ring c={[45, 114]} r={5.5} kind="key" i={5} />
      <Path d="M42.4 114.2 L44.3 116 L47.8 112" kind="key" i={6} />
      <Fill d="M57 109 h44 v4 h-44 z M57 117 h28 v3 h-28 z" i={5} />
      <Handles x={30} y={97} w={112} h={34} />
      <Dim a={[142, 75]} b={[142, 86]} label="10" offset={12} />
      <Arrow a={[164, 114]} b={[182, 114]} i={8} />
      <Frame x={192} y={28} w={104} h={26} r={8} i={9} />
      <Frame x={192} y={62} w={104} h={36} r={8} i={10} />
      <Frame x={192} y={106} w={104} h={26} r={8} kind="key" i={11} />
      <Fill d="M204 39 h40 v4 h-40 z M204 73 h52 v4 h-52 z M204 82 h36 v3 h-36 z M204 117 h40 v4 h-40 z" i={12} />
      <Arrow a={[244, 144]} b={[286, 144]} kind="key" i={13} />
      <Label at={[192, 147]} small>
        swipe
      </Label>
    </Sheet>
  );
}
