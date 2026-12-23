"use client";

import { HoloCard } from "anwyn/holo-card";
import "anwyn/holo-card.css";
import { Playground, choice, range, type PlaygroundSpec } from "@/components/playground";

const foils = {
  gold: ["#f3e3b8", "#cfa75a", "#9a7436", "#e6cf94"],
  silver: ["#f2f2ee", "#b4b8ba", "#83898c", "#d9dcdc"],
  rainbow: ["#ff8a5c", "#f2c14e", "#6fcf97", "#56a8f5", "#b07cf0"],
} as const;

const paletteOf = (name: "default" | keyof typeof foils) => (name === "default" ? {} : { palette: foils[name] });

const controls = {
  tilt: range(11, 0, 25, 1, { unit: "°" }),
  foil: choice(["default", "gold", "silver", "rainbow"], { prop: false }),
};

const spec: PlaygroundSpec<typeof controls> = {
  component: "HoloCard",
  entry: "holo-card",
  controls,
  fixed: ({ foil }) => paletteOf(foil),
  children: "<h3>The Falls</h3>",
  render: ({ tilt, foil }, style) => (
    <div className="flex justify-center">
      <HoloCard
        tilt={tilt}
        {...paletteOf(foil)}
        picture={<img src="/samples/p1039.jpg" alt="" />}
        style={{ fontSize: 13, ...style }}
      >
        <h3 className="text-[2em] font-medium tracking-[-0.025em]">The Falls</h3>
      </HoloCard>
    </div>
  ),
};

export const HoloCardPlayground = () => <Playground spec={spec} />;
