// Whether a scanner can tell the code from its ground. Pure.
import { warnOnce } from "../internal/dev";

/** The names a sheet of paper is likely to be given. A browser is asked about the rest. */
const NAMES: Record<string, string> = {
  black: "#000",
  white: "#fff",
  silver: "#c0c0c0",
  gray: "#808080",
  grey: "#808080",
  maroon: "#800000",
  red: "#f00",
  purple: "#800080",
  fuchsia: "#f0f",
  green: "#008000",
  lime: "#0f0",
  olive: "#808000",
  yellow: "#ff0",
  navy: "#000080",
  blue: "#00f",
  teal: "#008080",
  aqua: "#0ff",
  orange: "#ffa500",
  ivory: "#fffff0",
  beige: "#f5f5dc",
  transparent: "rgb(0 0 0 / 0)",
};

const part = (text: string, whole: number): number =>
  text.endsWith("%") ? (parseFloat(text) / 100) * whole : text === "none" ? 0 : Number(text);

/**
 * Red, green, blue (0 to 255) and how solid (0 to 1) a colour written as hex, rgb(), hsl() or a name is. Null when it
 * can't be told from the words alone, as with a variable or oklch().
 */
export function rgbOf(colour: string): number[] | null {
  const written = colour.trim().toLowerCase();
  const text = NAMES[written] ?? written;
  const hex = /^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/.exec(text)?.[1];
  if (hex) {
    const full = hex.length < 6 ? hex.replace(/./g, "$&$&") : hex;
    const [r, g, b, a = 255] = (full.match(/../g) ?? []).map((pair) => parseInt(pair, 16));
    return [r, g, b, a / 255];
  }
  const call = /^(rgb|hsl)a?\(([^()]*)\)$/.exec(text);
  if (!call) return null;
  const parts = call[2].split(/[\s,/]+/).filter(Boolean);
  if (parts.length < 3 || parts.length > 4) return null;
  const [x, y, z, alpha = "1"] = parts;
  const a = part(alpha, 1);
  let rgb: number[];
  if (call[1] === "rgb") rgb = [x, y, z].map((value) => part(value, 255));
  else {
    const hue = /^-?[\d.]+(deg)?$/.test(x) ? parseFloat(x) : NaN;
    const s = parseFloat(y) / 100;
    const l = parseFloat(z) / 100;
    rgb = [0, 8, 4].map((n) => {
      const k = (((n + hue / 30) % 12) + 12) % 12;
      return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
    });
  }
  return [...rgb, a].every(Number.isFinite) ? [...rgb, a] : null;
}

const light = (rgb: ArrayLike<number>): number => {
  const [r, g, b] = [0, 1, 2].map((i) => {
    const c = rgb[i] / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export function checkColours(code: ArrayLike<number> | null, ground: ArrayLike<number> | null): void {
  if (!code || !ground) return;
  const ratio = (light(ground) + 0.05) / (light(code) + 0.05);
  if (ratio < 1) {
    warnOnce("qr-inverted", "QR: the code is lighter than its ground. Many scanners can't read that.");
  } else if (ratio < 4) {
    warnOnce("qr-contrast", `QR: the code and its ground are too alike (${ratio.toFixed(1)}:1). Aim for 4:1 or more.`);
  }
}
