import type { ReactElement } from "react";
import { Label, Path, Sheet } from "./kit";

export function FlowBlueprint(): ReactElement {
  return (
    <Sheet note="given its steps and lines · it finds the places">
      <Path d="M24 76 H88 V104 H24 Z" i={0} />
      <Path d="M128 76 H192 V104 H128 Z" i={1} />
      <Path d="M232 42 H296 V70 H232 Z M232 110 H296 V138 H232 Z" i={2} />
      <Path d="M88 90 H126 M121 86 L126 90 L121 94" kind="key" i={3} />
      <Path d="M192 90 C212 90 212 56 230 56 M225 52 L230 56 L225 60" kind="key" i={4} />
      <Path d="M192 90 C212 90 212 124 230 124 M225 120 L230 124 L225 128" kind="key" i={4} />
      <Label at={[207, 60]} small>
        yes
      </Label>
      <Label at={[207, 128]} small>
        no
      </Label>
    </Sheet>
  );
}
