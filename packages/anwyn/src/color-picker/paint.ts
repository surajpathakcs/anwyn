// The colour as CSS variables, for everything that is drawn from it. Pure.
import type { CSSProperties } from "react";
import { parse, write } from "./spelling";
import type { ColourState } from "./use-colour";

const short = (x: number): string => x.toFixed(4);

export function paint({ colour, text }: ColourState, against: string | undefined): CSSProperties {
  const words = against === undefined ? null : parse(against);
  return {
    "--anwyn-color-h": colour.h.toFixed(2),
    "--anwyn-color-s": short(colour.s),
    "--anwyn-color-v": short(colour.v),
    "--anwyn-color-a": short(colour.a),
    "--anwyn-color-solid": write({ ...colour, a: 1 }, "rgb"),
    "--anwyn-color-now": text === "" ? "transparent" : write(colour, "rgb"),
    ...(words ? { "--anwyn-color-against": write(words, "rgb") } : null),
  } as CSSProperties;
}
