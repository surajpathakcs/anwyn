import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Label, Leader, Path, Ring, Sheet } from "./kit";

/** An arc of a face's edge, as far as the cut made by the one before it. */
const cut = (x: number): string =>
  `M${x - 21.6} 41.5 A32 32 0 1 1 ${x - 21.6} 88.5 A34.5 34.5 0 0 0 ${x - 21.6} 41.5 Z`;

export function AvatarBlueprint(): ReactElement {
  return (
    <Sheet note="cut round the one before · spreads and closes · 440 ms">
      <Ring c={[56, 65]} r={32} i={0} />
      <Path d={cut(102)} i={1} />
      <Path d={cut(148)} i={2} />
      <Fill d="M44 73 l7 -17 h3 l7 17 h-3.5 l-1.6 -4 h-6.8 l-1.6 4 z" tone="line" i={3} />
      <Ring c={[78.6, 87.6]} r={7.5} kind="key" i={5} />
      <Ring c={[78.6, 87.6]} r={10.2} kind="con" i={5} />
      <Leader from={[96, 116]} to={[80, 96]} label="a real hole" i={8} />
      <Dim a={[24, 33]} b={[180, 33]} label="its width, always" offset={10} />

      <Ring c={[56, 148]} r={18} kind="con" i={10} />
      <Ring c={[96, 148]} r={18} kind="con" i={11} />
      <Ring c={[136, 148]} r={18} kind="con" i={12} />
      <Arrow a={[160, 148]} b={[196, 148]} kind="key" i={14} />
      <Label at={[204, 148]} small>
        pointed at
      </Label>
      <Label at={[204, 65]} small>
        at rest
      </Label>
    </Sheet>
  );
}
