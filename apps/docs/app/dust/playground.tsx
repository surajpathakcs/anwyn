"use client";

import { Dust } from "anwyn/dust";
import "anwyn/dust.css";
import { Playground, choice, range, toggle, type PlaygroundSpec } from "@/components/playground";

const photo = {
  src: "/samples/p1043.jpg",
  width: 900,
  height: 1100,
  alt: "Granite cliffs above a still river lined with pines",
};

const controls = {
  cell: range(6, 3, 24, 1, { unit: "px" }),
  gap: range(1, 0, 6, 0.5, { unit: "px" }),
  touch: choice(["scroll", "blow"]),
  gatherOnEnter: toggle(true, { restart: true }),
};

const spec: PlaygroundSpec<typeof controls> = {
  component: "Dust",
  entry: "dust",
  controls,
  fixed: () => photo,
  replay: true,
  render: (values, style) => <Dust {...photo} {...values} style={style} className="mx-auto w-full max-w-[22rem]" />,
};

export const DustPlayground = () => <Playground spec={spec} />;
