import type { ReactElement } from "react";
import { Arrow, Fill, Frame, Label, Line, Sheet } from "./kit";

const KEPT = ["1", "2", "3", "4"];
/** Where each character stands in the field, and among the ones kept. */
const seat = (index: number) => 64 + index * 24 + Math.floor(index / 2) * 20;
const kept = (index: number) => 104 + index * 32;

export function MaskedFieldBlueprint(): ReactElement {
  return (
    <Sheet note="the caret counts characters, not places · dashes are stepped over">
      <Frame x={40} y={30} w={240} h={48} r={9} i={0} />
      {[0, 1, 2, 3, 4, 5].map((index) => (
        <Line
          key={index}
          a={[seat(index) - 7, 66]}
          b={[seat(index) + 7, 66]}
          kind={index < 4 ? "obj" : "con"}
          i={index + 1}
        />
      ))}
      {[1, 3].map((index) => (
        <Line key={index} a={[seat(index) + 18, 54]} b={[seat(index) + 26, 54]} kind="dim" i={7} />
      ))}
      {KEPT.map((digit, index) => (
        <g key={digit}>
          <Label at={[seat(index), 54]} anchor="middle" i={index + 2}>
            {digit}
          </Label>
          <Arrow a={[kept(index), 126]} b={[seat(index), 84]} kind="keydash" i={index + 9} />
          <Label at={[kept(index), 138]} anchor="middle" i={index + 9}>
            {digit}
          </Label>
        </g>
      ))}
      <Label at={[seat(4), 54]} anchor="middle" small i={8}>
        0
      </Label>
      <Label at={[seat(5), 54]} anchor="middle" small i={8}>
        0
      </Label>
      <Frame x={86} y={126} w={132} h={24} r={6} kind="key" i={8} />
      <Fill d="M166 44 h1.5 v20 h-1.5 z" tone="key" i={14} />
      <Label at={[226, 138]} small>
        what&apos;s kept
      </Label>
      <Label at={[seat(4) + 12, 90]} anchor="middle" small>
        still to come
      </Label>
    </Sheet>
  );
}
