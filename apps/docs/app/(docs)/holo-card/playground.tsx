"use client";

import { HoloCard, HoloScreen } from "anwyn/holo-card";
import "anwyn/holo-card.css";
import { Playground, choice, range, type PlaygroundSpec } from "@/components/playground";

const foils = {
  gold: ["#fff3c4", "#e0b04a", "#a8741f", "#f7dc8b"],
  ice: ["#e8fbff", "#8fd3e8", "#6f8fd8", "#d9e4ff"],
  moss: ["#f0f7c8", "#9cc46a", "#3f8f5c", "#d6f28a"],
} as const;

const paletteOf = (name: "default" | keyof typeof foils) => (name === "default" ? {} : { palette: foils[name] });

const controls = {
  tilt: range(11, 0, 25, 1, { unit: "°" }),
  foil: choice(["default", "gold", "ice", "moss"], { prop: false }),
};

const spec: PlaygroundSpec<typeof controls> = {
  component: "HoloCard",
  entry: "holo-card",
  also: ["HoloScreen"],
  controls,
  fixed: ({ foil }) => paletteOf(foil),
  children: "<HoloScreen>✾</HoloScreen>\n<h3>Fern</h3>",
  render: ({ tilt, foil }, style) => (
    <div className="flex justify-center">
      <HoloCard tilt={tilt} {...paletteOf(foil)} style={{ fontSize: 13, ...style }}>
        <HoloScreen>
          <span className="text-[6.6em] leading-none">✾</span>
        </HoloScreen>
        <h3 className="mt-[1em] text-[1.55em] font-medium">Fern</h3>
      </HoloCard>
    </div>
  ),
};

export const HoloCardPlayground = () => <Playground spec={spec} />;
