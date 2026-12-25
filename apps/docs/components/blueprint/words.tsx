import type { ReactElement } from "react";
import { Angle, Arrow, Dim, Fill, Frame, Label, Line, Path, Ring, Sheet } from "./kit";

/** One cell of the board from the front, and the same from its side, with the flap halfway down. */
export function WordsBlueprint(): ReactElement {
  return (
    <Sheet note="up to 5 letters on the way · 0.24 s fall · 2 bounces">
      <Frame x={52} y={36} w={84} h={116} r={5} i={0} />
      <Line a={[52, 94]} b={[136, 94]} kind="key" i={3} />
      <Fill d="M52 94 h84 l7 30 h-98 z" tone="soft" i={6} />
      <Path d="M52 94 h84 l7 30 h-98 z" kind="key" i={6} />
      <Path d="M68 60 L80 128 L94 76 L108 128 L120 60" kind="con" i={4} />
      <Ring c={[52, 94]} r={2.5} kind="key" i={5} />
      <Ring c={[136, 94]} r={2.5} kind="key" i={5} />
      <Dim a={[52, 94]} b={[52, 36]} label="half a letter" offset={14} />
      <Line a={[214, 36]} b={[214, 152]} i={2} />
      <Ring c={[218, 94]} r={3} kind="key" i={5} />
      <Line a={[218, 94]} b={[218, 38]} kind="keydash" i={7} />
      <Line a={[218, 94]} b={[266, 122]} kind="key" i={8} />
      <Line a={[218, 94]} b={[218, 150]} kind="keydash" i={9} />
      <Angle c={[218, 94]} r={30} from={-90} to={30} label="" />
      <Arrow a={[262, 128]} b={[238, 146]} kind="key" i={10} />
      <Label at={[256, 78]} small>
        falls
      </Label>
      <Label at={[222, 162]} small>
        and rattles, 17°, 5°
      </Label>
    </Sheet>
  );
}
