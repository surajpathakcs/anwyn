import { codeOf } from "./code";
import { checkColours, rgbOf } from "./contrast";
import type { QRSVGOptions } from "./types";

const safe = (text: string): string =>
  text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);

/**
 * The code as a whole SVG file, to save, print or send. It has no stylesheet behind it, so colours are what you pass
 * or near-black on white. A `picture` stays a link: pass a data URL if the file should carry it. Throws a
 * `RangeError` when the value is too long for any code.
 */
export function toSVG(options: QRSVGOptions): string {
  const { colour = "#1b1a17", ground = "#ffffff", picture, value, label = `QR code: ${value}` } = options;
  const code = codeOf(options);
  if (!code) throw new RangeError("anwyn: the value is too long for a QR code.");
  checkColours(rgbOf(colour), rgbOf(ground));
  const { side, path } = code;
  const image =
    code.picture && picture
      ? `<image href="${safe(picture)}" x="${code.picture.at}" y="${code.picture.at}" width="${code.picture.side}" height="${code.picture.side}" preserveAspectRatio="xMidYMid slice" style="clip-path:inset(0 round 18%)"/>`
      : "";
  // Ten pixels a module, so it's sharp wherever a size isn't given.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}" width="${side * 10}" height="${side * 10}" role="img" aria-label="${safe(label)}"><rect width="${side}" height="${side}" fill="${safe(ground)}"/><path fill="${safe(colour)}" fill-rule="evenodd" d="${path}"/>${image}</svg>`;
}
