import type { ReactElement } from "react";
import { Arrow, Fill, Frame, Label, Leader, Line, Path, Ring, Sheet } from "./kit";

export function SceneBlueprint(): ReactElement {
  return (
    <Sheet note="four corners, one transform · the room follows the screen">
      <Frame x={36} y={24} w={212} h={140} r={8} i={0} />
      <Path d="M86 44 L192 52 L182 112 L76 100 Z" kind="key" i={3} />
      <Path d="M82 40 L196 48 L185 117 L72 104 Z" i={4} />
      <Path d="M72 104 L185 117 L152 142 L44 124 Z" i={6} />
      <Fill d="M72 104 L185 117 L152 142 L44 124 Z" tone="soft" i={9} />
      <Line a={[92, 58]} b={[150, 62]} kind="con" i={8} />
      <Line a={[90, 68]} b={[134, 71]} kind="con" i={8} />
      <Ring c={[86, 44]} r={4} kind="key" i={10} />
      <Ring c={[192, 52]} r={4} kind="key" i={11} />
      <Ring c={[182, 112]} r={4} kind="key" i={12} />
      <Ring c={[76, 100]} r={4} kind="key" i={13} />
      <Arrow a={[166, 92]} b={[166, 66]} kind="key" i={15} />
      <Leader from={[268, 66]} to={[166, 76]} label="shot" />
      <Leader from={[268, 128]} to={[140, 126]} label="glow" />
      <Label at={[48, 40]} small>
        photo
      </Label>
    </Sheet>
  );
}
