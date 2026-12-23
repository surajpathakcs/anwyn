import type { ReactElement } from "react";
import { Arrow, Dim, Frame, Handles, Label, Line, Path, Sheet } from "./kit";

export function VideoBlueprint(): ReactElement {
  return (
    <Sheet note="520 ms to grow, 380 ms to go home · it plays from the press">
      <Frame x={24} y={92} w={80} h={45} r={4} kind="key" i={0} />
      <Path d="M33 121 l0 9 l7 -4.5 z" kind="key" i={2} />
      <Frame x={136} y={36} w={152} h={86} r={5} i={3} />
      <Handles x={136} y={36} w={152} h={86} />
      <Line a={[104, 92]} b={[136, 36]} kind="keydash" i={4} />
      <Line a={[104, 137]} b={[136, 122]} kind="keydash" i={4} />
      <Arrow a={[110, 112]} b={[130, 96]} kind="key" i={5} />
      <Line a={[146, 112]} b={[188, 112]} kind="key" i={6} />
      <Line a={[192, 112]} b={[232, 112]} i={7} />
      <Line a={[236, 112]} b={[278, 112]} i={8} />
      <Frame x={172} y={82} w={32} h={18} r={2} kind="con" i={9} />
      <Label at={[212, 94]} small>
        the frame there
      </Label>
      <Dim a={[136, 122]} b={[288, 122]} label="as large as fits" side={-1} offset={16} />
      <Label at={[64, 152]} anchor="middle" small>
        its place
      </Label>
    </Sheet>
  );
}
