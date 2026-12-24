"use client";

import { useState } from "react";
import { ColorField, ColorPicker } from "anwyn/color-picker";
import "anwyn/color-picker.css";

const LETTERING = "#fbfaf6";
const paints = [
  { color: "#a8452f", label: "Rust" },
  { color: "#7a5a7e", label: "Heather" },
  { color: "#4c6a4e", label: "Moss" },
  { color: "#8f9a62", label: "Lichen" },
  { color: "#48596a", label: "Slate" },
  { color: "#2c343b", label: "Wet slate" },
];

function Door({ colour }: { colour: string }) {
  return (
    <svg viewBox="0 0 240 340" className="h-auto w-full max-w-60" role="img" aria-label="The door of the Loft">
      <path d="M6 340V6h228v334" className="fill-background stroke-rule" strokeWidth="2" />
      <rect x="22" y="22" width="196" height="318" rx="2" fill={colour} />
      <g fill="none" strokeWidth="1.5">
        {[
          [44, 118, 68, 88],
          [128, 118, 68, 88],
          [44, 226, 68, 92],
          [128, 226, 68, 92],
        ].map(([x, y, width, height]) => (
          <g key={`${x} ${y}`}>
            <rect x={x} y={y} width={width} height={height} rx="1.5" stroke="rgb(0 0 0 / 0.28)" />
            <path d={`M${x + 1.5} ${y + height + 1.5}h${width}v${-height}`} stroke="rgb(255 255 255 / 0.2)" />
          </g>
        ))}
      </g>
      <text x="120" y="80" textAnchor="middle" fill={LETTERING} fontSize="27" fontWeight="500" letterSpacing="-0.5">
        The Loft
      </text>
      <circle cx="204" cy="216" r="6.5" fill="#c9a964" />
      <circle cx="202.5" cy="214" r="2" fill="#f1e0b4" />
    </svg>
  );
}

export function DoorDemo() {
  const [colour, setColour] = useState("#a8452f");
  return (
    <div className="mt-12 grid items-center gap-10 rounded-3xl bg-code p-7 sm:grid-cols-2 sm:p-10">
      <div className="flex justify-center self-end">
        <Door colour={colour} />
      </div>
      <ColorPicker
        className="justify-self-center"
        label="Colour of the door"
        value={colour}
        onValueChange={setColour}
        against={LETTERING}
        swatches={paints}
      />
    </div>
  );
}

export function SignDemo() {
  return (
    <div className="mt-6 grid gap-4 rounded-3xl bg-code p-7 sm:grid-cols-2 sm:p-10">
      <ColorField label="The sign by the road" defaultValue="#48596a" against="#ffffff" swatches={paints} />
      <ColorField label="Shade over the photo" defaultValue="rgb(44 52 59 / 0.6)" format="rgb" alpha />
    </div>
  );
}
