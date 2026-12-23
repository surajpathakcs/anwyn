/*
 * The rose's default colours, shadow to highlight, as #rrggbb: a garden rose, from wine through dusty
 * pink to peach. On paper it stops before cream, which would vanish there.
 */

/** The default palettes, one per scheme. Pass `palette` to the rose to replace them. */
export const PALETTES: Readonly<Record<"light" | "dark", readonly string[]>> = {
  light: ["#2B1218", "#55202C", "#833542", "#AE5560", "#C97B7C", "#D99C92"],
  dark: ["#3A1820", "#6B2A38", "#9C4452", "#C46A70", "#DB9490", "#EABBAC", "#F6DFD0"],
};

/** What it dries to as it withers: umber into straw, dark enough to hold on paper. */
export const DRIED: readonly string[] = [
  "#1C1610",
  "#33281C",
  "#4B3B29",
  "#645037",
  "#7D6647",
  "#937B58",
  "#A78F6B",
  "#B7A17E",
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
