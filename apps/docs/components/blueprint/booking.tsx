import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Sheet } from "./kit";

const days = [0, 1, 2, 3, 4, 5, 6];

export function BookingBlueprint(): ReactElement {
  return (
    <Sheet note="other weeks 1fr to 0fr · times open beneath · 420 ms">
      {[0, 1, 2, 3, 4].map((week) =>
        days.map((d) => (
          <Frame
            key={`${week}-${d}`}
            x={30 + d * 15}
            y={40 + week * 17}
            w={12}
            h={12}
            r={6}
            kind={week === 2 ? "obj" : "con"}
            i={week}
          />
        )),
      )}
      <Arrow a={[140, 80]} b={[168, 80]} kind="key" i={6} />
      {days.map((d) => (
        <Frame key={d} x={180 + d * 15} y={40} w={12} h={12} r={6} kind={d === 3 ? "key" : "obj"} i={8} />
      ))}
      {[0, 1, 2, 3, 4, 5].map((n) => (
        <Frame key={n} x={180 + (n % 3) * 35} y={66 + Math.floor(n / 3) * 20} w={32} h={15} r={4} i={10 + n} />
      ))}
      <Fill d="M192 70 h8 v4 h-8 z" tone="key" i={16} />
      <Dim a={[30, 40]} b={[30, 120]} label="month" side={-1} offset={8} />
      <Label at={[180, 122]} small>
        one week stays
      </Label>
    </Sheet>
  );
}
