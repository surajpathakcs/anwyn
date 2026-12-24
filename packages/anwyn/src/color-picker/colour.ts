// Colours as the picker holds them, and what can be worked out from one. Pure.
import { DEG, clamp, lerp } from "../internal/math";

/** Hue in degrees, 0 to 360; the rest 0 to 1. What the square and the rails show, so a hue outlives going grey. */
export interface Hsva {
  h: number;
  s: number;
  v: number;
  a: number;
}
/** Red, green and blue, 0 to 1. */
export type Rgb = readonly [number, number, number];
/** Lightness 0 to 1, chroma from 0 to about 0.32, hue in degrees. */
export interface Oklch {
  l: number;
  c: number;
  h: number;
}

export const turn = (degrees: number): number => ((degrees % 360) + 360) % 360;

export function toRgb({ h, s, v }: Hsva): Rgb {
  const channel = (n: number): number => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return [channel(5), channel(3), channel(1)];
}

export function fromRgb([r, g, b]: Rgb, a = 1): Hsva {
  const v = Math.max(r, g, b);
  const d = v - Math.min(r, g, b);
  // Less than this is only the dust of the sums.
  if (d < 1e-7) return { h: 0, s: 0, v, a };
  const h = v === r ? (g - b) / d : v === g ? 2 + (b - r) / d : 4 + (r - g) / d;
  return { h: turn(h * 60), s: d / v, v, a };
}

export function toHsl({ h, s, v }: Hsva): { h: number; s: number; l: number } {
  const l = v * (1 - s / 2);
  const most = Math.min(l, 1 - l);
  return { h, s: most > 1e-7 ? (v - l) / most : 0, l };
}

export function fromHsl(h: number, s: number, l: number, a = 1): Hsva {
  const v = l + s * Math.min(l, 1 - l);
  return { h: turn(h), s: v > 0 ? 2 * (1 - l / v) : 0, v, a };
}

const linear = (x: number): number => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
const curved = (x: number): number => (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055);

export function toOklch(rgb: Rgb): Oklch {
  const [r, g, b] = rgb.map(linear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const x = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const y = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const c = Math.hypot(x, y);
  return {
    l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    c: c < 1e-4 ? 0 : c,
    h: c < 1e-4 ? 0 : turn(Math.atan2(y, x) / DEG),
  };
}

function unbounded({ l, c, h }: Oklch): Rgb {
  const x = c * Math.cos(h * DEG);
  const y = c * Math.sin(h * DEG);
  const p = (l + 0.3963377774 * x + 0.2158037573 * y) ** 3;
  const q = (l - 0.1055613458 * x - 0.0638541728 * y) ** 3;
  const r = (l - 0.0894841775 * x - 1.291485548 * y) ** 3;
  return [
    curved(4.0767416621 * p - 3.3077115913 * q + 0.2309699292 * r),
    curved(-1.2684380046 * p + 2.6097574011 * q - 0.3413193965 * r),
    curved(-0.0041960863 * p - 0.7034186147 * q + 1.707614701 * r),
  ];
}

const fits = (rgb: Rgb): boolean => rgb.every((x) => x >= -0.0005 && x <= 1.0005);

/** One too strong for the screen gets weaker until it fits, and keeps its hue and lightness. */
export function fromOklch(wanted: Oklch, a = 1): Hsva {
  const one = { ...wanted, l: clamp(wanted.l) };
  let rgb = unbounded(one);
  if (!fits(rgb)) {
    let [low, high] = [0, one.c];
    for (let i = 0; i < 20; i++) {
      const c = (low + high) / 2;
      if (fits(unbounded({ ...one, c }))) low = c;
      else high = c;
    }
    rgb = unbounded({ ...one, c: low });
  }
  return fromRgb([clamp(rgb[0]), clamp(rgb[1]), clamp(rgb[2])], a);
}

/** Black has no hue or saturation of its own, and grey no hue: they keep the ones before them. */
export const keepHue = (next: Hsva, last: Hsva): Hsva =>
  next.v === 0 ? { ...next, h: last.h, s: last.s } : next.s === 0 ? { ...next, h: last.h } : next;

const luminance = (rgb: Rgb): number => {
  const [r, g, b] = rgb.map(linear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** The WCAG 2 contrast of two colours that hide what's behind them, 1 to 21. */
export function contrastOf(one: Rgb, other: Rgb): number {
  const [low, high] = [luminance(one), luminance(other)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

const over = (top: Hsva, under: Rgb): Rgb => {
  const [r, g, b] = toRgb(top);
  return [lerp(under[0], r, top.a), lerp(under[1], g, top.a), lerp(under[2], b, top.a)];
};
const WHITE: Rgb = [1, 1, 1];
const BLACK: Rgb = [0, 0, 0];

/** The contrast of words on a colour. When it lets what's behind it through, the worse of white and black there. */
export const contrast = (ground: Hsva, words: Hsva): number =>
  Math.min(
    ...[WHITE, BLACK].map((behind) => {
      const seen = over(ground, behind);
      return contrastOf(seen, over(words, seen));
    }),
  );

export type Grade = "AAA" | "AA" | "large" | "low";

/** What WCAG 2 says of that contrast. "large" is enough for large words only. */
export const gradeOf = (ratio: number): Grade =>
  ratio >= 7 ? "AAA" : ratio >= 4.5 ? "AA" : ratio >= 3 ? "large" : "low";

/** Which of black and white is the easier to see on it. */
export const inkOn = (ground: Hsva): "dark" | "light" => {
  const seen = over(ground, WHITE);
  return contrastOf(seen, BLACK) > contrastOf(seen, WHITE) ? "dark" : "light";
};
