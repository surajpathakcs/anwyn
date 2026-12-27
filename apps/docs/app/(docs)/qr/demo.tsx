"use client";

import { useState } from "react";
import { QR, toSVG } from "anwyn/qr";
import "anwyn/qr.css";

const soft =
  "min-h-11 rounded-full border border-rule px-5 text-sm font-medium aria-pressed:bg-foreground aria-pressed:text-background";

export function CardDemo() {
  const [value, setValue] = useState("https://example.com/rooms/heather");
  const [round, setRound] = useState(true);
  const [green, setGreen] = useState(false);
  const shape = round ? "round" : "square";
  const colour = green ? "#2f4a3a" : undefined;

  const save = () => {
    const file = new Blob([toSVG({ value, shape, color: colour })], { type: "image/svg+xml" });
    const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(file), download: "code.svg" });
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <div className="mt-12 flex flex-wrap items-center gap-8 rounded-3xl bg-code p-7 sm:p-9">
      <QR value={value} shape={shape} color={colour} className="[--anwyn-qr-size:14rem]" />
      <div className="grid min-w-0 flex-1 basis-64 gap-4">
        <p className="text-2xl font-medium tracking-tight">On the card by the bed</p>
        <label className="grid gap-1.5 text-sm text-muted">
          What it says
          <input
            className="min-h-11 w-full rounded-xl border border-rule bg-background px-4 text-base text-foreground"
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={soft} aria-pressed={round} onClick={() => setRound(!round)}>
            Round
          </button>
          <button type="button" className={soft} aria-pressed={green} onClick={() => setGreen(!green)}>
            Green ink
          </button>
          <button type="button" className={soft} onClick={save}>
            Save as SVG
          </button>
        </div>
      </div>
    </div>
  );
}
