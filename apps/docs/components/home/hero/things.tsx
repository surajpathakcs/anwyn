"use client";

import Link from "next/link";
import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Button, LikeButton, LiquidButton, SlideButton } from "anwyn/button";
import "anwyn/button.css";
import { Calendar } from "anwyn/date-picker";
import "anwyn/date-picker.css";
import { ThemeSwitch } from "anwyn/theme-switch";
import "anwyn/theme-switch.css";
import { ToggleGroup } from "anwyn/toggle-group";
import "anwyn/toggle-group.css";
import { Figures } from "@/components/home/figures";
import { setDark, useDark } from "@/components/site-theme/store";
import { AGAIN } from "./drop";

const lift = "shadow-[0_2px_4px_rgb(0_0_0/0.14),0_28px_50px_-18px_rgb(0_0_0/0.5)]";

function Like() {
  const [liked, setLiked] = useState(false);
  return (
    <LikeButton
      theme="light"
      variant="plain"
      className={`bg-[#fbeee0] text-xl ${lift}`}
      liked={liked}
      onLikedChange={setLiked}
      count={liked ? 129 : 128}
    />
  );
}

/** Turns the real page dark. */
const Night = () => (
  <ThemeSwitch
    dark={useDark()}
    onDarkChange={setDark}
    label="Dark page"
    style={{ "--anwyn-size": "1.7rem" } as CSSProperties}
  />
);

/** The hours left on the day the calendar shows. */
function Booking() {
  const [time, setTime] = useState("11:30");
  return (
    <div className="flex h-full flex-col justify-between">
      <p className="px-1 leading-5 font-medium">Tuesday 18 May</p>
      <ToggleGroup
        theme="dark"
        label="Time"
        fill
        value={time}
        onValueChange={setTime}
        options={["10:00", "11:30", "14:00"].map((value) => ({ value, label: value }))}
      />
      <Button
        theme="dark"
        className="w-full"
        onClick={() => new Promise<void>((done) => window.setTimeout(done, 1100))}
      >
        {`Book ${time}`}
      </Button>
    </div>
  );
}

/** Lets the whole heap fall once more, when its tick has been seen. */
function Again() {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div ref={box} data-own-drag="" className={`w-76 rounded-full bg-white p-3 ${lift}`}>
      <SlideButton
        theme="light"
        className="w-full"
        onConfirm={() => {
          window.setTimeout(() => box.current?.dispatchEvent(new CustomEvent(AGAIN, { bubbles: true })), 650);
        }}
      >
        Slide to drop it all again
      </SlideButton>
    </div>
  );
}

export type Piece = "calendar" | "money" | "garden" | "booking" | "again" | "night" | "liquid" | "like";

/** What falls. The ground is the same by day and by night, so these are too, all but the switch. */
export const things: Record<Piece, ReactNode> = {
  calendar: (
    <div className={`w-72 rounded-[1.5rem] bg-[#1c1a17] p-4 ${lift}`}>
      <Calendar theme="dark" defaultValue="2027-05-18" defaultMonth="2027-05" />
    </div>
  ),
  money: (
    <div
      data-theme="light"
      className={`h-64 w-64 rounded-[1.5rem] bg-white p-5 text-[#171717] scheme-light [--background:#fff] [--foreground:#171717] [--muted:#666] ${lift}`}
    >
      <Figures theme="light" />
    </div>
  ),
  garden: (
    <div className={`h-[186px] w-60 rounded-[1.25rem] bg-white p-2.5 text-[#1c1a17] ${lift}`}>
      <div className="h-32 rounded-[0.8rem] bg-[url(/scenes/herbs/photo.webp)] bg-[length:380%] bg-[position:0%_46%]" />
      <p className="mt-2 px-1.5 font-medium">The herb garden</p>
    </div>
  ),
  booking: (
    <div className={`h-[145px] w-64 rounded-[1.5rem] bg-[#1c1a17] p-3.5 text-white ${lift}`}>
      <Booking />
    </div>
  ),
  again: <Again />,
  night: (
    <div className="flex rounded-full">
      <Night />
    </div>
  ),
  liquid: (
    <LiquidButton
      as={Link}
      href="/sections/compose"
      draggable={false}
      theme="light"
      className="text-lg [--anwyn-button-color:#2f4a3c] [--anwyn-button-ink:#f6f2e7]"
    >
      Build your own site
    </LiquidButton>
  ),
  like: <Like />,
};
