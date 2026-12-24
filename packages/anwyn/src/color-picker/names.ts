// What a person would call a colour, in English. Pure.
import type { Oklch } from "./colour";

/** Where each hue ends, in OKLCH degrees. */
const HUES: readonly (readonly [number, string])[] = [
  [12, "pink"],
  [42, "red"],
  [78, "orange"],
  [116, "yellow"],
  [132, "lime"],
  [165, "green"],
  [205, "teal"],
  [242, "sky blue"],
  [282, "blue"],
  [306, "violet"],
  [336, "purple"],
  [361, "pink"],
];

export const hueName = (h: number): string => HUES.find(([end]) => h < end)?.[1] ?? "red";

function family({ l, h }: Oklch): string {
  const name = hueName(h);
  // Dark orange is brown, and dark yellow olive.
  if (name === "orange" && l < 0.6) return "brown";
  if ((name === "yellow" || name === "lime") && l < 0.62) return "olive";
  return name;
}

const capital = (words: string): string => words.charAt(0).toUpperCase() + words.slice(1);

export function nameOf(colour: Oklch): string {
  const { l, c } = colour;
  if (l > 0.985 && c < 0.01) return "White";
  if (l < 0.12) return "Black";
  const shade = l > 0.82 ? "pale" : l < 0.4 ? "dark" : "";
  if (c < 0.018) return capital(`${shade === "pale" ? "light" : shade} grey`.trim());
  const strength = c < 0.075 ? "greyish" : l >= 0.4 && l <= 0.82 && c > 0.19 ? "bright" : "";
  return capital([shade, strength, family(colour)].filter(Boolean).join(" "));
}
