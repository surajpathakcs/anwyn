"use client";

import { Pond } from "anwyn/pond";
import "anwyn/pond.css";
import { Playground, choice, range, toggle, type PlaygroundSpec } from "@/components/playground";

const photo = {
  src: "/samples/p15.jpg",
  width: 900,
  height: 1100,
  alt: "A thin waterfall in a mossy gorge, slate stones in front",
  focus: [0.5, 0.7] as const,
};

const controls = {
  strength: range(1, 0, 2, 0.1),
  ambient: toggle(true),
  touch: choice(["scroll", "ripple"]),
};

const spec: PlaygroundSpec<typeof controls> = {
  component: "Pond",
  entry: "pond",
  controls,
  fixed: () => photo,
  render: (values, style) => (
    <Pond {...photo} {...values} style={style} className="mx-auto aspect-[4/5] w-full max-w-[24rem] rounded-xl" />
  ),
};

export const PondPlayground = () => <Playground spec={spec} />;
