import { codeOf } from "./code";
import { warnOnce } from "../internal/dev";
import { checkColours, rgbOf } from "./contrast";
import type { QRSVGOptions } from "./types";

const safe = (text: string): string =>
  text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);

/** The file has nothing behind it, so a see-through ground is anybody's guess. */
function warnOfColours(colour: string, ground: string): void {
  const code = rgbOf(colour);
  const paper = rgbOf(ground);
  if (!code || !paper) {
    warnOnce("qr-unread", `QR: can't tell whether "${colour}" on "${ground}" can be scanned. Try it with a phone.`);
  } else if (paper[3] < 1) {
    warnOnce("qr-through", "QR: the ground is see-through, so can't tell what the code will stand on. Make it solid.");
  } else {
    // A see-through code takes some of the paper's colour.
    checkColours(
      paper.slice(0, 3).map((under, i) => under + (code[i] - under) * code[3]),
      paper,
    );
  }
}

/**
 * The code as a whole SVG file, to save, print or send. It has no stylesheet behind it, so colours are what you pass
 * or near-black on white. A `picture` stays a link: pass a data URL if the file should carry it. Throws a
 * `RangeError` when the value is too long for any code.
 */
export function toSVG(options: QRSVGOptions): string {
  const { colour = "#1b1a17", ground = "#ffffff", picture, value, label = `QR code: ${value}` } = options;
  const code = codeOf(options);
  if (!code) throw new RangeError("anwyn: the value is too long for a QR code.");
  warnOfColours(colour, ground);
  const { side, path } = code;
  const image =
    code.picture && picture
      ? `<image href="${safe(picture)}" x="${code.picture.at}" y="${code.picture.at}" width="${code.picture.side}" height="${code.picture.side}" preserveAspectRatio="xMidYMid slice" style="clip-path:inset(0 round 18%)"/>`
      : "";
  // Ten pixels a module, so it's sharp wherever a size isn't given.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}" width="${side * 10}" height="${side * 10}" role="img" aria-label="${safe(label)}"><rect width="${side}" height="${side}" fill="${safe(ground)}"/><path fill="${safe(colour)}" fill-rule="evenodd" d="${path}"/>${image}</svg>`;
}
