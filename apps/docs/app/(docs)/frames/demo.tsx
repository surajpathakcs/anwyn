"use client";

import { useState, type CSSProperties, type ReactElement } from "react";
import { Browser, Phone, Tablet, type FrameColour } from "anwyn/frames";
import "anwyn/frames.css";
import { HouseOnPhone, HouseWide } from "./house";

const button =
  "min-h-11 rounded-full border border-current/20 px-4 text-sm hover:bg-current/5 aria-pressed:bg-current/8 focus-visible:outline-2 focus-visible:outline-offset-2";
/** The time and the battery, over a dark photograph. */
const white = { "--anwyn-frames-status": "#fff" } as CSSProperties;
const colours: readonly FrameColour[] = ["graphite", "silver", "sand"];

export function TogetherDemo(): ReactElement {
  const [colour, setColour] = useState<FrameColour>("silver");
  return (
    <div className="mt-12">
      <div className="relative pb-[9%]">
        <Browser colour={colour} address="theguesthouse.example" className="w-[93%]! ms-0!">
          <HouseWide />
        </Browser>
        <Phone colour={colour} status="over" className="absolute! end-0 bottom-0 w-[23%]!" style={white}>
          <HouseOnPhone />
        </Phone>
      </div>
      <div className="mt-8 flex flex-wrap gap-2">
        {colours.map((name) => (
          <button
            key={name}
            type="button"
            className={button}
            aria-pressed={colour === name}
            onClick={() => setColour(name)}
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}

export function TiltDemo(): ReactElement {
  return (
    <div className="mt-8 flex justify-center gap-[9%] px-[5%] py-8">
      <Phone tilt="left" colour="sand" scroll>
        <HouseOnPhone />
      </Phone>
      <Phone tilt="right" colour="graphite" src="/samples/film-tall.mp4" label="A waterfall in the woods" />
    </div>
  );
}

export const TabletDemo = (): ReactElement => (
  <Tablet className="mt-8" colour="graphite" src="/samples/p1043-wide.jpg" label="The view from the Garden Room" />
);
