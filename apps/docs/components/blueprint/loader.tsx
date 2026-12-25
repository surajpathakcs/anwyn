import type { ReactElement } from "react";
import { Dim, Frame, Label, Line, Ring, Sheet } from "./kit";

export function LoaderBlueprint(): ReactElement {
  return (
    <Sheet note="unseen for 300 ms · then a word, and later another">
      <Line a={[24, 96]} b={[296, 96]} kind="dim" i={0} />
      <Ring c={[44, 96]} r={3} kind="key" i={1} />
      <Frame x={86} y={72} w={48} h={48} r={24} kind="con" i={3} />
      <Ring c={[110, 96]} r={14} kind="key" i={4} />
      <Ring c={[202, 96]} r={14} i={6} />
      <Frame x={172} y={126} w={60} h={12} r={3} i={7} />
      <Ring c={[276, 96]} r={14} i={8} />
      <Frame x={246} y={126} w={60} h={24} r={3} i={9} />
      <Dim a={[44, 96]} b={[110, 96]} label="after" offset={34} />
      <Label at={[202, 132]} anchor="middle" small>
        Still…
      </Label>
      <Label at={[276, 132]} anchor="middle" small>
        Longer…
      </Label>
      <Label at={[44, 112]} anchor="middle" small>
        asked
      </Label>
    </Sheet>
  );
}
