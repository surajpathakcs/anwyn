"use client";

import { HoloCard } from "anwyn/holo-card";
import "anwyn/holo-card.css";
import { Playground, choice, range, toggle, type PlaygroundSpec } from "@/components/playground";
import { SkillFace, skills } from "./skill-card";

const foils = {
  gold: ["#fff3c4", "#e0b04a", "#a8741f", "#f7dc8b"],
  ice: ["#e8fbff", "#8fd3e8", "#6f8fd8", "#d9e4ff"],
  moss: ["#f0f7c8", "#9cc46a", "#3f8f5c", "#d6f28a"],
} as const;

const paletteOf = (name: "default" | keyof typeof foils) => (name === "default" ? {} : { palette: foils[name] });

const controls = {
  tilt: range(11, 0, 25, 1, { unit: "°" }),
  foil: toggle(true),
  colours: choice(["default", "gold", "ice", "moss"], { prop: false }),
};

const spec: PlaygroundSpec<typeof controls> = {
  component: "HoloCard",
  entry: "holo-card",
  also: ["HoloScreen"],
  controls,
  fixed: ({ foil, colours }) => (foil ? paletteOf(colours) : {}),
  children: "<h3>Machine learning</h3>\n<HoloScreen>✦</HoloScreen>",
  render: ({ tilt, foil, colours }, style) => (
    <div className="flex justify-center">
      <HoloCard tilt={tilt} foil={foil} {...paletteOf(colours)} style={{ fontSize: 13, ...style }}>
        <SkillFace skill={skills[0]} at={0} />
      </HoloCard>
    </div>
  ),
};

export const HoloCardPlayground = () => <Playground spec={spec} />;
