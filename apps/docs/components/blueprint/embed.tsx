import type { ReactElement } from "react";
import { Arrow, Frame, Label, Line, Path, Sheet } from "./kit";

export function EmbedBlueprint(): ReactElement {
  return (
    <Sheet note="nothing of theirs until the press">
      <Frame x={20} y={72} w={96} h={54} r={5} kind="key" i={0} />
      <Path d="M31 107 l0 10 l8 -5 z" kind="key" i={2} />
      <Label at={[68, 140]} anchor="middle" small>
        your picture
      </Label>

      <Arrow a={[126, 99]} b={[154, 99]} kind="key" i={4} />
      <Label at={[140, 89]} anchor="middle" small>
        press
      </Label>

      <Label at={[164, 46]} small>
        title
      </Label>
      <Path d="M292 42 l8 8 M300 42 l-8 8" i={6} />
      <Frame x={164} y={58} w={136} h={82} r={5} i={5} />
      <Frame x={171} y={65} w={122} h={68} r={2} kind="con" i={7} />
      <Label at={[232, 99]} anchor="middle" small>
        their player
      </Label>
      <Line a={[232, 140]} b={[232, 150]} kind="dim" i={8} />
      <Label at={[232, 158]} anchor="middle" small>
        hears the time
      </Label>
    </Sheet>
  );
}
