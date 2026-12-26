import type { ReactElement } from "react";
import { Label, Line, Path, Sheet } from "./kit";

export function PieBlueprint(): ReactElement {
  return (
    <Sheet note="six at most · percents always add up to 100">
      <Path d="M90 38 A48 48 0 1 1 48 109" i={0} />
      <Path d="M90 56 A30 30 0 1 1 64 100" i={0} />
      <Line a={[90, 38]} b={[90, 56]} i={1} />
      <Line a={[48, 109]} b={[64, 100]} i={1} />
      <Path d="M45 104 A48 48 0 0 1 86 38" kind="key" i={2} />
      <Path d="M61 96 A30 30 0 0 1 86 56" kind="key" i={2} />
      <Line a={[45, 104]} b={[61, 96]} kind="key" i={3} />
      <Line a={[86, 38]} b={[86, 56]} kind="key" i={3} />
      <Path d="M42 82 L58 82 M46 64 L62 71 M58 49 L69 61" kind="keydash" i={4} />
      <Line a={[180, 60]} b={[276, 60]} kind="dim" i={5} />
      <Line a={[180, 86]} b={[276, 86]} kind="dim" i={5} />
      <Line a={[180, 112]} b={[276, 112]} kind="dim" i={5} />
      <Label at={[204, 54]} small>
        a name
      </Label>
      <Label at={[266, 54]} small>
        62%
      </Label>
      <Label at={[202, 106]} small>
        other
      </Label>
      <Label at={[266, 106]} small>
        38%
      </Label>
    </Sheet>
  );
}
