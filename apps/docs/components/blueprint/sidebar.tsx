import type { ReactElement } from "react";
import { Dim, Fill, Frame, Label, Line, Sheet } from "./kit";

const ROWS = [46, 68, 90, 112];
const icons = (x: number) => ROWS.map((y) => `M${x} ${y} h10 v10 h-10 z`).join(" ");

export function SidebarBlueprint(): ReactElement {
  return (
    <Sheet note="words clipped, never squeezed · 320 ms">
      {/* Open */}
      <Frame x={20} y={32} w={104} h={116} r={8} i={0} />
      <Frame x={26} y={64} w={92} h={18} r={5} kind="key" i={3} />
      <Fill d={icons(30)} i={2} />
      <Fill d="M48 48 h40 v5 h-40 z M48 70 h52 v5 h-52 z M48 92 h32 v5 h-32 z M48 114 h46 v5 h-46 z" i={4} />
      {/* Folded */}
      <Frame x={170} y={32} w={30} h={116} r={8} i={5} />
      <Frame x={174} y={64} w={22} h={18} r={5} kind="key" i={6} />
      <Fill d={icons(180)} i={7} />
      {/* The card beside a folder */}
      <Frame x={214} y={86} w={86} h={48} r={8} kind="con" i={9} />
      <Fill d="M224 96 h38 v5 h-38 z M224 110 h54 v4 h-54 z M224 120 h44 v4 h-44 z" i={10} />
      <Line a={[200, 95]} b={[214, 95]} kind="keydash" i={11} />
      {/* The same heights on both */}
      <Line a={[40, 51]} b={[180, 51]} kind="keydash" i={12} />
      <Line a={[40, 117]} b={[180, 117]} kind="keydash" i={13} />
      <Dim a={[20, 148]} b={[124, 148]} label="16em" side={-1} offset={10} />
      <Dim a={[170, 148]} b={[200, 148]} label="4em" side={-1} offset={10} />
      <Label at={[147, 24]} anchor="middle" small>
        icons stay put
      </Label>
      <Label at={[257, 78]} anchor="middle" small>
        card
      </Label>
    </Sheet>
  );
}
