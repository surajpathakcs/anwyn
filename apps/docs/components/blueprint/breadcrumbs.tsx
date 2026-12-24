import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Handles, Label, Line, Path, Sheet } from "./kit";

const word = (x: number, y: number, w: number): string => `M${x} ${y} h${w} v6 h${-w} z`;
const chevron = (x: number, y: number): string => `M${x} ${y} l3 3 l-3 3`;

export function BreadcrumbsBlueprint(): ReactElement {
  return (
    <Sheet note="measured before it's drawn · folds from the second on · 280 ms">
      {/* All of them */}
      <Fill d={word(24, 41, 34)} i={0} />
      <Frame x={74} y={34} w={46} h={20} r={5} kind="con" i={1} />
      <Fill d={word(80, 41, 34)} i={1} />
      <Frame x={134} y={34} w={54} h={20} r={5} kind="con" i={1} />
      <Fill d={word(140, 41, 42)} i={1} />
      <Fill d={word(208, 41, 30)} i={2} />
      <Fill d={word(260, 41, 40)} tone="line" i={2} />
      <Path d={`${chevron(65, 41)} ${chevron(126, 41)} ${chevron(195, 41)} ${chevron(247, 41)}`} kind="dim" i={3} />
      <Line a={[97, 58]} b={[86, 92]} kind="keydash" i={5} />
      <Line a={[161, 58]} b={[96, 92]} kind="keydash" i={5} />
      {/* In less room */}
      <Frame x={16} y={90} w={190} h={32} r={0} kind="con" i={6} />
      <Fill d={word(24, 103, 34)} i={7} />
      <Frame x={74} y={96} w={26} h={20} r={5} kind="key" i={8} />
      <Handles x={74} y={96} w={26} h={20} />
      <Fill d="M81 105 h2.4 v2.4 h-2.4 z M85.8 105 h2.4 v2.4 h-2.4 z M90.6 105 h2.4 v2.4 h-2.4 z" tone="key" i={9} />
      <Fill d={word(118, 103, 26)} i={7} />
      <Fill d={word(162, 103, 38)} tone="line" i={7} />
      <Path d={`${chevron(65, 103)} ${chevron(106, 103)} ${chevron(151, 103)}`} kind="dim" i={8} />
      {/* The menu */}
      <Frame x={74} y={126} w={78} h={44} r={6} i={10} />
      <Fill d={`${word(84, 135, 34)} ${word(84, 153, 42)}`} i={11} />
      <Arrow a={[248, 106]} b={[228, 106]} kind="key" i={12} />
      <Label at={[252, 106]} small>
        less room
      </Label>
      <Dim a={[206, 90]} b={[206, 122]} label="1 line" offset={8} />
      <Label at={[280, 28]} anchor="middle" small>
        stays
      </Label>
      <Label at={[41, 28]} anchor="middle" small>
        stays
      </Label>
    </Sheet>
  );
}
