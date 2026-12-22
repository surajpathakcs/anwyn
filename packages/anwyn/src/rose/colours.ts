/*
 * The rose's default colours, shadow to highlight, as #rrggbb. Cool, deep shadows against warm,
 * saturated light: the aurora is pale, soft and peach, so the rose is dark where it's dark, fully
 * saturated, and its shadows sit opposite the aurora's hue. On paper it stops at orange, since
 * cream would vanish there.
 */

/** The default palettes, one per scheme. Pass `palette` to the rose to replace them. */
export const PALETTES: Readonly<Record<"light" | "dark", readonly string[]>> = {
  light: ["#24177A", "#3B32E8", "#6A35EE", "#B530C2", "#E8327E", "#FF3F5A", "#FF6A3A", "#FF8F3A"],
  dark: ["#1A1466", "#3B32E8", "#7B3BF2", "#C63FC8", "#F43F8E", "#FF4D5E", "#FF7A3D", "#FFAE5C", "#FFE0B0"],
};

/** What it dries to as it withers: deep burgundy into rust, dark enough to hold on paper. */
export const DRIED: readonly string[] = [
  "#24100F",
  "#3E1A1C",
  "#5C2427",
  "#7A3330",
  "#94463A",
  "#A85E48",
  "#B8775A",
  "#C48F6E",
];

/** Steps in each colour gradient. A cell's key is its shade, plus SHADES once it has dried. */
export const SHADES = 64;

/** A lookup table of SHADES `rgb()` strings, blended through the #rrggbb stops, shadow to highlight. */
export const lut = (stops: readonly string[]) =>
  Array.from({ length: SHADES }, (_, i) => {
    const at = (i / (SHADES - 1)) * (stops.length - 1);
    const k = Math.min(stops.length - 2, Math.floor(at));
    const f = at - k;
    const rgb = (h: string) => [1, 3, 5].map((j) => parseInt(h.slice(j, j + 2), 16));
    const a = rgb(stops[k]);
    const b = rgb(stops[k + 1]);
    return `rgb(${a.map((x, j) => Math.round(x + (b[j] - x) * f)).join(",")})`;
  });

/** The default and dried gradients as lookup tables, built once. */
export const LUTS: Readonly<Record<"light" | "dark" | "dried", readonly string[]>> = {
  light: lut(PALETTES.light),
  dark: lut(PALETTES.dark),
  dried: lut(DRIED),
};
