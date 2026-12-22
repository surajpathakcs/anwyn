import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Handles, Label, Line, Path, Ring, Sheet } from "./kit";

const X = 90;
const Y = 46;
const W = 140;
const H = 44;
const MARKS = [60, 127, 194, 261] as const;
const ROW = 138;

export function ButtonBlueprint(): ReactElement {
  return (
    <Sheet note="the words keep their place under the mark, so the size never changes">
      <Frame x={X} y={Y} w={W} h={H} r={11.5} i={0} />
      <Frame x={X + 19} y={Y + 12} w={W - 38} h={20} kind="pad" i={1} />
      <Fill d={`M${X + 27} ${Y + 19} h40 v6 h-40 z M${X + 72} ${Y + 19} h41 v6 h-41 z`} tone="line" i={2} />
      <Path d={`M${X} ${Y + 20} V${Y + 11.5} A11.5 11.5 0 0 1 ${X + 11.5} ${Y} H${X + 62}`} kind="key" i={3} />
      <Handles x={X} y={Y} w={W} h={H} />
      <Dim a={[X + W, Y]} b={[X + W, Y + H]} label="2.75em" offset={14} />
      <Dim a={[X, Y]} b={[X + 19, Y]} label="1.2" offset={8} />
      <Label at={[X - 8, Y + 6]} anchor="end" small>
        light follows
      </Label>
      <Label at={[X - 8, Y + 14]} anchor="end" small>
        the mouse
      </Label>

      <Fill d={`M${MARKS[0] - 14} ${ROW - 2.5} h28 v5 h-28 z`} tone="line" i={8} />
      <Path d={`M${MARKS[1] - 9} ${ROW} A9 9 0 0 1 ${MARKS[1]} ${ROW - 9}`} kind="key" i={9} />
      <Ring c={[MARKS[1], ROW]} r={9} kind="con" i={9} />
      <Ring c={[MARKS[2], ROW]} r={9} kind="key" i={10} />
      <Path
        d={`M${MARKS[2] - 4.2} ${ROW + 0.4} L${MARKS[2] - 1.3} ${ROW + 3.2} L${MARKS[2] + 4.2} ${ROW - 2.8}`}
        kind="key"
        i={11}
      />
      <Fill d={`M${MARKS[3] - 14} ${ROW - 2.5} h28 v5 h-28 z`} tone="line" i={12} />
      {([20, 14, 14] as const).map((from, k) => (
        <Arrow key={MARKS[k]} a={[MARKS[k] + from, ROW]} b={[MARKS[k + 1] - (k === 2 ? 20 : 14), ROW]} i={13 + k} />
      ))}
      <Line a={[24, 112]} b={[296, 112]} kind="grid" i={6} />
      {["150 ms", "500 ms or more", "1600 ms"].map((label, k) => (
        <Label
          key={label}
          at={[(MARKS[k] + MARKS[k + 1]) / 2 + (k === 0 ? 3 : k === 2 ? -3 : 0), ROW + 20]}
          anchor="middle"
          small
        >
          {label}
        </Label>
      ))}
    </Sheet>
  );
}
