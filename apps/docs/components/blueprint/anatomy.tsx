import type { ReactElement } from "react";
import { Dim, Fill, Frame, Handles, Label, Line, Path, Sheet } from "./kit";

export function AnatomyBlueprint(): ReactElement {
  return (
    <Sheet note="getBoundingClientRect · computed style · no wrapper box">
      <Frame x={32} y={40} w={144} h={64.8} i={0} />
      <Handles x={32} y={40} w={144} h={64.8} />
      <Fill d="M32 40 H176 V104.8 H32 Z M42.8 50.8 V94 H165.2 V50.8 Z" tone="soft" i={2} />
      <Frame x={42.8} y={50.8} w={122.4} h={43.2} kind="pad" i={3} />
      {[42.8, 86, 129.2].map((x) => (
        <Frame key={x} x={x} y={50.8} w={36} h={43.2} kind="con" i={4} />
      ))}
      <Fill d="M78.8 50.8 H86 V94 H78.8 Z M122 50.8 H129.2 V94 H122 Z" i={5} />
      <Dim a={[32, 40]} b={[176, 40]} label="320" />
      <Dim a={[176, 40]} b={[176, 104.8]} label="144" i={21} />
      <Label at={[104, 45.4]} anchor="middle" small>
        24
      </Label>
      <Label at={[37.4, 72.4]} anchor="middle" small>
        24
      </Label>
      <Label at={[82.4, 72.4]} anchor="middle" small>
        16
      </Label>
      <Label at={[32, 116]} small>
        div · 320 × 144 · p 24 · flex row · gap 16 · px
      </Label>

      <Path d="M210 150 L266 150 L298 126 L242 126 Z" i={10} />
      <Path d="M234 144 L256 144 L268 135 L246 135 Z" kind="key" i={11} />
      <Path d="M210 100 L266 100 L298 76 L242 76 Z" kind="con" i={12} />
      <Path d="M234 94 L256 94 L268 85 L246 85 Z" kind="keydash" i={13} />
      <Line a={[234, 144]} b={[234, 94]} kind="con" i={14} />
      <Line a={[256, 144]} b={[256, 94]} kind="con" i={14} />
      <Line a={[268, 135]} b={[268, 85]} kind="con" i={14} />
      <Line a={[246, 135]} b={[246, 85]} kind="con" i={14} />
      <Label at={[206, 68]} small>
        overlay · aria-hidden
      </Label>
      <Label at={[206, 162]} small>
        page · no wrapper
      </Label>
      <Label at={[300, 112]} anchor="end" small>
        portal
      </Label>
    </Sheet>
  );
}
