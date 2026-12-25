import type { HTMLAttributes, ReactNode, Ref } from "react";
import type { Theme } from "../internal/media";

/** Where the light is at a place: the sun is up, a little below the horizon, or gone. */
export type GlobeLight = "day" | "dusk" | "night";

export interface GlobePlace {
  id: string;
  /** Degrees, north and east positive. */
  at: readonly [lat: number, lng: number];
  /** Its name, on the world and in the list. */
  label: string;
  /** Shown under its name once it's chosen. */
  content?: ReactNode;
}

export interface GlobeRoute {
  /** The `id` of a place. */
  from: string;
  /** The `id` of a place. */
  to: string;
}

export interface GlobeLabels {
  /** What the world is called as a thing to turn with the arrow keys. */
  turn: string;
  /** Which way it faces, as whole degrees. */
  facing: (lat: number, lng: number) => string;
  /** The light at a place, read after its name. */
  light: (light: GlobeLight) => string;
  /** A route, in words. */
  route: (from: string, to: string) => string;
}

export interface GlobeProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /** What the world shows, in words: "Where our guests come from". */
  label: string;
  places?: readonly GlobePlace[];
  /** Arcs from place to place. They draw themselves once, when first seen. */
  routes?: readonly GlobeRoute[];
  /** The chosen place, when the app keeps it. The world turns to it. */
  selected?: string | null;
  defaultSelected?: string | null;
  onSelectedChange?: (id: string | null) => void;
  /** The side lit by the sun: now, at a moment, or `false` for even light all round. Default "now". */
  sun?: "now" | Date | false;
  /** Turns slowly by itself, until someone touches it. Default false. */
  turn?: boolean;
  /** Changes or translates the words for screen readers. */
  labels?: Partial<GlobeLabels>;
  theme?: Theme;
  ref?: Ref<HTMLDivElement>;
}
