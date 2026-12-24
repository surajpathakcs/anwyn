import type { ReactElement } from "react";
import { Arrow, Dim, Fill, Frame, Label, Sheet } from "./kit";

const WAYS = ["(07400) 123456", "0044 7400 123 456", "+44-7400-123456"];

export function PhoneFieldBlueprint(): ReactElement {
  return (
    <Sheet note="the code finds the country · the country finds the spaces">
      {WAYS.map((way, index) => (
        <g key={way}>
          <Label at={[20, 40 + index * 26]} i={index}>
            {way}
          </Label>
          <Arrow a={[116, 40 + index * 26]} b={[138, 60 + index * 6]} i={index + 3} />
        </g>
      ))}
      <Frame x={144} y={44} w={156} h={44} r={9} i={5} />
      <Frame x={152} y={56} w={24} h={20} r={5} kind="key" i={6} />
      <Label at={[164, 66]} anchor="middle" i={7}>
        GB
      </Label>
      <Label at={[186, 70]} i={8}>
        +44
      </Label>
      <Label at={[212, 70]} i={9}>
        7400
      </Label>
      <Label at={[240, 70]} i={9}>
        123456
      </Label>
      <Fill d="M186 54 h34 v3 h-34 z" i={7} />
      <Dim a={[212, 88]} b={[228, 88]} label="4" side={-1} offset={10} />
      <Dim a={[240, 88]} b={[264, 88]} label="6" side={-1} offset={10} />
      <Arrow a={[164, 94]} b={[164, 136]} kind="key" i={12} />
      <Frame x={144} y={140} w={104} h={22} r={6} kind="con" i={13} />
      <Label at={[196, 151]} anchor="middle" i={14}>
        +447400123456
      </Label>
    </Sheet>
  );
}
