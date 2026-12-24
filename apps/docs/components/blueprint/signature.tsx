import type { ReactElement } from "react";
import { Dim, Fill, Frame, Label, Leader, Line, Sheet } from "./kit";

export function SignatureBlueprint(): ReactElement {
  return (
    <Sheet note="thin when quick · full when slow">
      <Frame x={40} y={36} w={240} h={96} r={9} i={0} />
      <Line a={[56, 105]} b={[264, 105]} kind="con" i={3} />
      <Line a={[58, 92]} b={[66, 100]} kind="dim" i={4} />
      <Line a={[66, 92]} b={[58, 100]} kind="dim" i={4} />
      {/* One stroke: full at the slow turns, thin across the quick middle. */}
      <Fill
        d="M80 96 C86 66 106 52 114 62 C124 76 100 108 112 108 C134 106 160 70 190 69 C206 70 196 96 212 96 C222 96 232 86 244 76 C236 92 224 104 210 103 C188 101 200 76 188 74 C166 75 138 111 112 115 C88 116 112 74 107 65 C100 58 88 76 80 96 Z"
        tone="line"
        i={8}
      />
      <Leader from={[86, 22]} to={[108, 59]} label="slow" anchor="end" />
      <Leader from={[176, 22]} to={[152, 87]} label="quick" />
      <Dim a={[280, 36]} b={[280, 132]} label="2" offset={10} />
      <Dim a={[40, 132]} b={[280, 132]} label="5" offset={12} side={-1} />
      <Label at={[160, 168]} anchor="middle" small>
        cropped to the ink, as SVG
      </Label>
    </Sheet>
  );
}
