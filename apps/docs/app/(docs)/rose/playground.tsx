"use client";

import { Rose } from "anwyn/rose";
import { Playground, choice, type PlaygroundSpec } from "@/components/playground";

const palettes = {
  dusk: ["#1b2440", "#4b4f7a", "#a7708f", "#e8b49a", "#f7e6cf"],
  aurora: ["#1a1466", "#3b32e8", "#7b3bf2", "#f43f8e", "#ff7a3d", "#ffae5c"],
  moss: ["#14241b", "#2f5a3c", "#6f9458", "#b9c97e", "#f1f0cf"],
} as const;

const paletteOf = (name: "default" | keyof typeof palettes) => (name === "default" ? {} : { palette: palettes[name] });

const controls = {
  colours: choice(["default", "dusk", "moss", "aurora"], { prop: false }),
  touch: choice(["scroll", "turn"]),
};

const spec: PlaygroundSpec<typeof controls> = {
  component: "Rose",
  entry: "rose",
  stylesheet: false,
  controls,
  fixed: ({ colours }) => paletteOf(colours),
  replay: true,
  render: ({ colours, touch }, style) => (
    <Rose {...paletteOf(colours)} touch={touch} style={style} className="mx-auto w-full max-w-[22rem]" />
  ),
};

export const RosePlayground = () => <Playground spec={spec} />;
