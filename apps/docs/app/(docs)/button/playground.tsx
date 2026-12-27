"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import { Playground, type Controls, type PlaygroundSpec } from "@/components/playground";
import * as specs from "./specs";

interface Kind {
  name: string;
  hint: string;
  photo?: boolean;
  draw: (frame: (piece: ReactNode) => ReactNode) => ReactNode;
}

/** Hides what kind of controls a button has, so that all of them fit in one list. */
const kind = <C extends Controls>(name: string, hint: string, spec: PlaygroundSpec<C>, photo = false): Kind => ({
  name,
  hint,
  photo,
  draw: (frame) => <Playground key={name} spec={spec} frame={frame} />,
});

const kinds: readonly Kind[] = [
  kind("Button", "Press it, then change how long the request takes", specs.button),
  kind("Roll", "Point at it", specs.roll),
  kind("Liquid", "Point at it, then leave", specs.liquid),
  kind("Pour", "Point at it from any side", specs.pour),
  kind("Magnetic", "Come near it", specs.magnetic),
  kind("Hold", "Tap it, then hold it", specs.hold),
  kind("Slide", "Drag it across", specs.slide),
  kind("Glass", "For photographs", specs.glass, true),
  kind("Morph", "Press it", specs.morph),
  kind("Like", "Press it, then again", specs.like),
  kind("Expand", "Point at it", specs.expand),
];

/** Every button in one place: choose one, change it, take the code. */
export function ButtonPlayground() {
  const [chosen, setChosen] = useState(kinds[0]);
  const { hint, photo } = chosen;

  return chosen.draw((piece) => (
    <>
      <div role="group" aria-label="Which button" className="mb-4 flex flex-wrap gap-1">
        {kinds.map((one) => (
          <button
            key={one.name}
            type="button"
            aria-pressed={one === chosen}
            onClick={() => setChosen(one)}
            className="min-h-11 rounded-full px-4 text-[15px] text-muted transition-colors hover:text-foreground focus-visible:outline-2 aria-pressed:bg-foreground aria-pressed:text-background sm:min-h-10"
          >
            {one.name}
          </button>
        ))}
      </div>
      <div
        className={`relative isolate mb-4 grid min-h-80 grid-rows-[1fr_auto] place-items-center overflow-hidden rounded-3xl p-6 ${photo ? "bg-[#3b4636] text-white" : "bg-code"}`}
      >
        {photo ? (
          <Image
            src="/samples/p1018.jpg"
            alt=""
            fill
            sizes="(min-width: 832px) 784px, 100vw"
            className="-z-10 object-cover"
          />
        ) : null}
        <div className="flex max-w-full justify-center">{piece}</div>
        <p className={`text-center text-sm ${photo ? "text-white/85" : "text-muted"}`}>{hint}</p>
      </div>
    </>
  ));
}
