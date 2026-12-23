import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Path, Sheet } from "./kit";

export function PanelsBlueprint(): ReactElement {
  return (
    <Sheet note="the photo stays still, only the opening widens · 700 ms">
      <Frame x={31} y={40} w={18} h={106} r={6} i={0} />
      <Fill d="M38 104 h4 v32 h-4 z" i={2} />
      <Label at={[40, 156]} anchor="middle" small>
        closed
      </Label>

      <Frame x={55} y={40} w={100} h={106} r={6} i={1} />
      <Path d="M55 110 L78 84 L96 102 L116 78 L155 112" kind="dim" i={3} />
      <Fill d="M65 122 h40 v6 h-40 z M65 133 h62 v4 h-62 z" i={4} />
      <Label at={[105, 156]} anchor="middle" small>
        open
      </Label>

      <Frame x={163} y={40} w={100} h={106} r={6} kind="con" i={5} />
      <Path d="M163 110 L185 85 M241 92.7 L263 112" kind="con" i={6} />
      <Fill
        d="M191 40 h44 a6 6 0 0 1 6 6 v94 a6 6 0 0 1 -6 6 h-44 a6 6 0 0 1 -6 -6 v-94 a6 6 0 0 1 6 -6 z"
        tone="soft"
        i={7}
      />
      <Frame x={185} y={40} w={56} h={106} r={6} kind="key" i={7} />
      <Path d="M185 85 L186 84 L204 102 L224 78 L241 92.7" kind="dim" i={8} />
      <Arrow a={[182, 62]} b={[168, 62]} kind="key" i={9} />
      <Arrow a={[244, 62]} b={[258, 62]} kind="key" i={9} />
      <Dim a={[185, 40]} b={[241, 40]} label="opening" offset={12} />
      <Dim a={[163, 146]} b={[263, 146]} label="the whole photo" side={-1} offset={12} />

      <Frame x={271} y={40} w={18} h={106} r={6} i={2} />
      <Fill d="M278 104 h4 v32 h-4 z" i={3} />
    </Sheet>
  );
}
