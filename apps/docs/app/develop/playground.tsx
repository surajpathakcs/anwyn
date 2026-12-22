"use client";

import type { CSSProperties } from "react";
import { Develop, type DevelopPhoto } from "anwyn/develop";
import "anwyn/develop.css";
import { Playground, choice, range, type PlaygroundSpec } from "@/components/playground";

const photos: DevelopPhoto[] = [
  { src: "/samples/p1015.jpg", alt: "People on a flat cliff top above a long blue fjord", caption: "the fjord, early" },
  {
    src: "/samples/p1018.jpg",
    alt: "A wet single-track road winding under green cliffs in mist",
    caption: "road to the pass",
  },
  { src: "/samples/p1039.jpg", alt: "A tall waterfall falling into a mossy green gorge", caption: "falls, after rain" },
  { src: "/samples/p10.jpg", alt: "Treetops in front of a calm blue sea and far hills", caption: "above the trees" },
  { src: "/samples/p29.jpg", alt: "Snow on steep mountains under a clear blue sky", caption: "last light, snow" },
];

// The captions in a handwriting face from the visitor's system, as a person would write on the strip.
const hand = { "--anwyn-develop-caption-font": '"Segoe Script", "Bradley Hand", cursive' } as CSSProperties;

const controls = {
  duration: range(8000, 0, 20000, 500, { unit: "ms", restart: true }),
  seed: range(1, 1, 20, 1, { restart: true }),
  touch: choice(["scroll", "drag"]),
  theme: choice(["auto", "light", "dark"]),
};

const spec: PlaygroundSpec<typeof controls> = {
  component: "Develop",
  entry: "develop",
  controls,
  colours: {
    "--anwyn-develop-paper": { label: "Paper", default: "#fbfaf6" },
    "--anwyn-develop-ink": { label: "Caption ink", default: "#3b3a36" },
  },
  fixed: () => ({ photos }),
  replay: true,
  render: (values, style) => (
    <Develop {...values} photos={photos} style={{ ...hand, ...style }} className="rounded-2xl bg-code" />
  ),
};

export const DevelopPlayground = () => <Playground spec={spec} />;
