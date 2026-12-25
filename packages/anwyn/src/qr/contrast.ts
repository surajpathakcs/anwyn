// Whether a scanner can tell the code from its ground. Pure.
import { warnOnce } from "../internal/dev";

/** Red, green and blue of a colour written as #rgb or #rrggbb; anything else is null. */
export function rgbOf(colour: string): number[] | null {
  const hex = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(colour.trim())?.[1];
  if (!hex) return null;
  const full = hex.length === 3 ? hex.replace(/./g, "$&$&") : hex;
  return [0, 2, 4].map((at) => parseInt(full.slice(at, at + 2), 16));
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
