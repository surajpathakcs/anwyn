"use client";

import Image from "next/image";
import { useState } from "react";
import { Compare } from "anwyn/compare";
import "anwyn/compare.css";

/** Film grain, drawn by the browser so there's no second picture to fetch. */
const grain = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope="2.4" intercept="-0.7"/><feFuncG type="linear" slope="2.4" intercept="-0.7"/><feFuncB type="linear" slope="2.4" intercept="-0.7"/></feComponentTransfer></filter><rect width="180" height="180" filter="url(#g)"/></svg>',
)}")`;

const photo = "/samples/p1015.jpg";
const sizes = "(min-width: 832px) 784px, 100vw";

export function PrintDemo() {
  return (
    <Compare
      className="mt-12 aspect-[3/2] rounded-3xl"
      label="Compare 1968 with today"
      beforeLabel="1968"
      afterLabel="Today"
      valueText={(value) => `${value}% 1968`}
      before={
        <div className="relative h-full overflow-hidden">
          <Image
            src={photo}
            alt="The burn below the house in 1968, on a faded brown print"
            fill
            loading="eager"
            draggable={false}
            sizes={sizes}
            className="object-cover [filter:sepia(0.8)_saturate(0.7)_contrast(0.8)_brightness(1.12)_blur(0.5px)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-45 mix-blend-overlay"
            style={{ backgroundImage: grain }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 shadow-[inset_0_0_7em_rgb(52_30_8/0.55)]"
          />
        </div>
      }
      after={
        <div className="relative h-full">
          <Image
            src={photo}
            alt="The same burn today, in full colour"
            fill
            loading="eager"
            draggable={false}
            sizes={sizes}
            className="object-cover"
          />
        </div>
      }
    />
  );
}

function Card({ dark, nights, onNights }: { dark?: boolean; nights: number; onNights: (nights: number) => void }) {
  const step = "grid size-11 place-items-center rounded-full border border-current/20 text-lg disabled:opacity-40";
  return (
    <div
      className={`flex h-full flex-col items-center justify-center gap-4 p-8 text-center ${dark ? "bg-[#1b1a17] text-[#eae7df]" : "bg-[#fbfaf6] text-[#262421]"}`}
    >
      <p className="text-2xl font-medium tracking-[-0.03em] text-balance">The Garden Room</p>
      <p className="tabular-nums">
        {nights} {nights === 1 ? "night" : "nights"}, £{nights * 124}
      </p>
      <div className="flex gap-3">
        <button
          type="button"
          className={step}
          aria-label={`One night fewer, ${dark ? "dark" : "light"} card`}
          disabled={nights <= 1}
          onClick={() => onNights(nights - 1)}
        >
          −
        </button>
        <button
          type="button"
          className={step}
          aria-label={`One night more, ${dark ? "dark" : "light"} card`}
          disabled={nights >= 14}
          onClick={() => onNights(nights + 1)}
        >
          +
        </button>
      </div>
    </div>
  );
}

export function SchemeDemo() {
  const [nights, setNights] = useState(2);
  return (
    <Compare
      className="mt-6 h-72 rounded-3xl border border-edge"
      label="Compare light and dark"
      valueText={(value) => `${value}% light`}
      before={<Card nights={nights} onNights={setNights} />}
      after={<Card dark nights={nights} onNights={setNights} />}
    />
  );
}
