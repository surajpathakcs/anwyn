import type { ReactElement } from "react";
import { Label, Line, Path, Sheet } from "./kit";

export function SheetImportBlueprint(): ReactElement {
  return (
    <Sheet note="read in the browser · nothing is sent until it's right">
      <Path d="M28 42 H124 V138 H28 Z M28 61 H124 M28 80 H124 M28 99 H124 M28 118 H124 M60 42 V138 M92 42 V138" i={0} />
      <Path d="M63 83 H89 V96 H63 Z" kind="key" i={1} />
      <Path d="M31 121 H57 V134 H31 Z" kind="key" i={1} />
      <Line a={[134, 90]} b={[166, 90]} kind="keydash" i={2} />
      <Path d="M160 85 L167 90 L160 95" kind="key" i={2} />
      <Path d="M178 62 H292 M178 90 H292 M178 118 H292" i={3} />
      <Path d="M214 68 H286 V84 H214 Z" kind="key" i={4} />
      <Path d="M214 96 H286 V112 H214 Z" kind="key" i={4} />
      <Label at={[193, 80]} small>
        3
      </Label>
      <Label at={[193, 108]} small>
        5
      </Label>
    </Sheet>
  );
}
