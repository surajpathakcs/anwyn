import type { ReactElement } from "react";
import { Dim, Fill, Frame, Line, Sheet } from "./kit";

export function MenuBlueprint(): ReactElement {
  return (
    <Sheet note="a move towards the submenu is forgiven · 300 ms">
      <Frame x={40} y={32} w={108} h={128} r={9} i={0} />
      <Frame x={46} y={60} w={96} h={22} r={5} kind="key" i={3} />
      <Fill d="M54 44 h48 v5 h-48 z M54 96 h62 v5 h-62 z M54 120 h40 v5 h-40 z M54 144 h54 v5 h-54 z" i={2} />
      <Fill d="M54 69 h56 v5 h-56 z" tone="key" i={4} />
      <Frame x={176} y={54} w={104} h={104} r={9} i={5} />
      <Fill d="M188 68 h52 v5 h-52 z M188 92 h70 v5 h-70 z M188 116 h44 v5 h-44 z M188 140 h60 v5 h-60 z" i={6} />
      <Line a={[108, 72]} b={[176, 54]} kind="keydash" i={8} />
      <Line a={[108, 72]} b={[176, 158]} kind="keydash" i={9} />
      <Line a={[108, 72]} b={[188, 119]} kind="key" i={10} />
      <Dim a={[40, 32]} b={[148, 32]} label="13 em" offset={-10} />
    </Sheet>
  );
}
