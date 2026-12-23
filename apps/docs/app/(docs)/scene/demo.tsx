"use client";

import { useState } from "react";
import { Scene } from "anwyn/scene";
import "anwyn/scene.css";
import { herbs, night } from "@/content/rooms";

const site = {
  shot: "/scenes/quirran.webp",
  alt: "The website of Quirran, a guest house: a misty ridge, then its rooms, a snowy valley and how to book",
  stops: [0, 560, 1110, 1844, 2544],
};
const button =
  "min-h-11 rounded-full px-4 text-sm text-muted transition-colors hover:text-ink aria-pressed:bg-ink/8 aria-pressed:text-ink";

/** The same page in two rooms, and its switch. */
export function RoomsDemo() {
  const [room, setRoom] = useState<"day" | "night">("day");
  const [awake, setAwake] = useState<boolean>();
  return (
    <div className="mt-12">
      <Scene
        key={room}
        room={room === "day" ? herbs : night}
        {...site}
        loading="eager"
        awake={awake}
        onAwakeChange={setAwake}
        className="rounded-3xl"
      />
      <div className="mt-4 flex flex-wrap gap-1">
        {(["day", "night"] as const).map((name) => (
          <button
            key={name}
            type="button"
            className={button}
            aria-pressed={room === name}
            onClick={() => {
              if (room === name) return;
              setRoom(name);
              setAwake(undefined);
            }}
          >
            {name === "day" ? "By day" : "By night"}
          </button>
        ))}
        <button type="button" className={`${button} ml-auto`} onClick={() => setAwake(!awake)}>
          {awake ? "Put it to sleep" : "Wake it"}
        </button>
      </div>
    </div>
  );
}

/** Moves with the visitor's own scrolling. */
export function PageDemo() {
  return <Scene className="mt-6 rounded-3xl" room={night} {...site} stops={undefined} scroll="page" />;
}

/** Real buttons on the screen. */
export function LiveDemo() {
  const [nights, setNights] = useState(2);
  const step =
    "grid size-20 place-items-center rounded-full border border-current/25 text-4xl disabled:opacity-40 focus-visible:outline-4 focus-visible:outline-offset-4";
  return (
    <Scene className="mt-6 rounded-3xl" room={herbs} label="A booking form on a laptop" light="#f3f0e9">
      <div className="flex h-full flex-col items-center justify-center gap-8 bg-[#f3f0e9] text-center text-[#262421]">
        <p className="text-7xl font-medium tracking-[-0.03em]">The Garden Room</p>
        <p className="text-3xl tabular-nums" aria-live="polite">
          {nights} {nights === 1 ? "night" : "nights"}, £{nights * 124}
        </p>
        <div className="flex gap-6">
          <button
            type="button"
            className={step}
            aria-label="One night fewer"
            disabled={nights <= 1}
            onClick={() => setNights(nights - 1)}
          >
            −
          </button>
          <button
            type="button"
            className={step}
            aria-label="One night more"
            disabled={nights >= 14}
            onClick={() => setNights(nights + 1)}
          >
            +
          </button>
        </div>
      </div>
    </Scene>
  );
}
