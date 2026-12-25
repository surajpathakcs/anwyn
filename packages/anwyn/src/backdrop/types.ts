import type { HTMLAttributes, ReactNode, Ref } from "react";
import type { Theme } from "../internal/media";

export type BackdropKind = "dawn" | "mist" | "leaves" | "water" | "paper" | "stars";

export interface BackdropProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * Lies over it. Behind text in solid colours that are all dark or all light, the drawing keeps at least 4.5 to 1 to
   * each of them. If there are both, only to those that cover more. Text on a background of its own isn't counted.
   */
  children?: ReactNode;
  /** Default "dawn". */
  kind?: BackdropKind;
  /** Up to four CSS colours, in place of the kind's own. */
  colours?: readonly string[];
  /** How fast it goes: 1 is its own slow pace, 0 stands still. Default 1. */
  pace?: number;
  /** How much of it there is, from 0 (a plain ground) to 1. Default 1. */
  strength?: number;
  /** Another number is another picture of the same kind. Default 1. */
  seed?: number;
  theme?: Theme;
  ref?: Ref<HTMLDivElement>;
}

/** A kind's part of the drawing, in a file of its own so that a page loads only what it shows. */
export interface Kind {
  /** Drawing pixels for each CSS pixel. Soft things need few. 0 is as many as the screen has. */
  sharp: number;
  /** GLSL with a `vec3 scene(vec2 p)`: the colour at p, in CSS px from the top left. */
  source: string;
  /** Numbers for uA and uB, four for each thing it draws. */
  things?: (seed: number, width: number) => { a: number[]; b: number[] };
}
