"use client";

import { Panels, type Panel } from "anwyn/panels";
import "anwyn/panels.css";

const rooms: readonly Panel[] = [
  {
    id: "ridge",
    title: "The Ridge",
    detail: "The top room, with a window over the road and a bath under the roof.",
    src: "/samples/p1018.jpg",
    alt: "A narrow road curving below green cliffs under a pale, cloudy sky.",
    position: "50% 62%",
  },
  {
    id: "sound",
    title: "The Sound",
    detail: "It faces the water, and gets the last of the light.",
    src: "/samples/p10.jpg",
    alt: "Dark treetops in front of a strip of blue water, with low hills on the far side.",
    position: "55% 38%",
  },
  {
    id: "burn",
    title: "The Burn",
    detail: "On the ground floor, where you fall asleep to running water.",
    src: "/samples/p15.jpg",
    alt: "A thin waterfall dropping between dark, mossy cliffs onto grey rocks.",
    position: "57% 28%",
  },
  {
    id: "stacks",
    title: "The Stacks",
    detail: "Two beds and a deep sill to sit on when the weather comes in.",
    src: "/samples/p1050.jpg",
    alt: "Two pale sea stacks standing in dark green water beside a line of cliffs.",
    position: "48% 55%",
  },
  {
    id: "pines",
    title: "The Pines",
    detail: "The quiet one at the back, with its own door to the garden.",
    src: "/samples/p1043.jpg",
    alt: "Tall pines beside a still river, with a grey rock face behind them.",
    position: "52% 45%",
  },
];

export function PanelsDemo() {
  return <Panels className="mt-12" label="Rooms" items={rooms} />;
}
