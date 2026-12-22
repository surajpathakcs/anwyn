"use client";

import { Sundial } from "anwyn/sundial";
import "anwyn/sundial.css";
import { Playground, choice, toggle, type PlaygroundSpec } from "@/components/playground";

const places = {
  Kathmandu: { latitude: 27.7172, longitude: 85.324, timeZone: "Asia/Kathmandu" },
  Reykjavik: { latitude: 64.1466, longitude: -21.9426, timeZone: "Atlantic/Reykjavik" },
  Nairobi: { latitude: -1.2921, longitude: 36.8219, timeZone: "Africa/Nairobi" },
  Sydney: { latitude: -33.8688, longitude: 151.2093, timeZone: "Australia/Sydney" },
};

const controls = {
  city: choice(["Kathmandu", "Reykjavik", "Nairobi", "Sydney"], { prop: false }),
  hourCycle: choice(["h12", "h23"]),
  caption: toggle(true),
  theme: choice(["auto", "light", "dark"]),
};

const spec: PlaygroundSpec<typeof controls> = {
  component: "Sundial",
  entry: "sundial",
  controls,
  colours: {
    "--anwyn-sundial-rim": { label: "Rim", default: "#f1ede5" },
    "--anwyn-sundial-ink": { label: "Numbers", default: "#5f5748" },
    "--anwyn-sundial-pin": { label: "Pin", default: "#8a6a3c" },
  },
  fixed: ({ city }) => ({ place: city, ...places[city] }),
  render: ({ city, ...values }, style) => (
    <Sundial place={city} {...places[city]} {...values} style={style} className="mx-auto" />
  ),
};

export const SundialPlayground = () => <Playground spec={spec} />;
