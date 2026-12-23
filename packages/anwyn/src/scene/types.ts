import type { ComponentPropsWithRef, ReactNode } from "react";

/** A place in the photo: pixels from its left edge, then from its top. */
export type ScenePoint = readonly [x: number, y: number];

/** The root's lifecycle word (`data-anwyn-state`). */
export type SceneState = "loading" | "asleep" | "waking" | "awake" | "still" | "error";

/** A photo with a screen in it, and how that screen and the room light each other. Only the first three are needed. */
export interface SceneRoom {
  /** The photo. */
  photo: string;
  /** The photo's width and height, in the pixels its corners are given in. */
  size: readonly [width: number, height: number];
  /** The corners of its screen: top left, top right, bottom right, bottom left. */
  screen: readonly [ScenePoint, ScenePoint, ScenePoint, ScenePoint];
  /** How wide the real screen is for its height. Default 1.6. */
  ratio?: number;
  /** Whether the photo's screen is transparent. The page then lies behind the photo, which keeps its own edges. Default false. */
  cut?: boolean;
  /** The photo's shape in black, laid over it to darken the room. */
  dim?: string;
  /** What the screen lights, as three pictures: in pure red, green and blue on black. */
  glow?: readonly [red: string, green: string, blue: string];
  /** What the glass reflects. */
  mirror?: string;
  /** How bright the room is, 0 to 1. Needs `dim`. Default [1, 1]. */
  brightness?: readonly [asleep: number, awake: number];
  /** How bright the screen gets, 0 to 1. Default 1. */
  power?: number;
  /** How much of `mirror` shows, 0 to 1. Default [0.3, 0.06]. */
  reflection?: readonly [asleep: number, awake: number];
}

/** The words on the button that stops the page from scrolling. */
export interface SceneLabels {
  /** Default "Pause". */
  pause: string;
  /** Default "Play". */
  play: string;
}

interface SharedProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** The photo, where its screen is, and its layers. */
  room: SceneRoom;
  /** How wide the screen is in the page's own CSS pixels. Default 1120. */
  width?: number;
  /** The colour the screen gives off. Default: the average of what `shot` shows, or a soft white. */
  light?: string;
  /** Whether the screen is on, if you keep track of it yourself. */
  awake?: boolean;
  /** Whether it starts on. Default: off, and it wakes when it comes into view. */
  defaultAwake?: boolean;
  /** Called when it wakes by itself. */
  onAwakeChange?: (awake: boolean) => void;
  /** When its pictures are fetched. "eager" for a scene at the top of a page. Default "lazy". */
  loading?: "lazy" | "eager";
}

interface ShotProps {
  /** A picture of the page. Taller than the screen, it scrolls. */
  shot: string;
  /** What the picture shows. */
  alt: string;
  /** Names the scene for screen readers. Default none: `alt` says it. */
  label?: string;
  /** By itself, with the visitor's own scrolling, or not at all. Default "auto". */
  scroll?: "auto" | "page" | "none";
  /** Where "auto" rests, in the page's CSS pixels from its top. Default: one screen at a time. */
  stops?: readonly number[];
  /** The words on its button, in your language. */
  labels?: Partial<SceneLabels>;
  /** For a shot on another site: with it, and CORS there, its colours can be read. */
  crossOrigin?: "anonymous" | "use-credentials";
  children?: undefined;
}

interface LiveProps {
  /** Something live on the screen, such as a video. It can't be reached while the screen is off. */
  children: ReactNode;
  /** Names the scene for screen readers. */
  label: string;
  shot?: undefined;
  alt?: undefined;
  scroll?: undefined;
  stops?: undefined;
  labels?: undefined;
  crossOrigin?: undefined;
}

/** `className`, `style`, `ref` and all other props go to the root `<div>`. */
export type SceneProps = SharedProps & (ShotProps | LiveProps);
