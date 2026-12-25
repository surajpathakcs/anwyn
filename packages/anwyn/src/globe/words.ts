import type { GlobeLabels } from "./types";

export const WORDS: GlobeLabels = {
  turn: "Turn the world",
  facing: (lat, lng) =>
    `${String(Math.abs(lat))}° ${lat < 0 ? "south" : "north"}, ${String(Math.abs(lng))}° ${lng < 0 ? "west" : "east"}`,
  light: (light) => ({ day: "by day", dusk: "at dusk", night: "by night" })[light],
  route: (from, to) => `From ${from} to ${to}`,
};

/** Degrees that a press of an arrow key turns it by. */
const STEP = 15;
export const KEYS: Record<string, readonly [lat: number, lng: number]> = {
  ArrowLeft: [0, -STEP],
  ArrowRight: [0, STEP],
  ArrowUp: [STEP, 0],
  ArrowDown: [-STEP, 0],
};
