// Everything a drawing of a code needs, for the component and the string alike. Pure.
import { warnOnce } from "../internal/dev";
import { holeFor, pathOf, QUIET } from "./draw";
import { encode } from "./encode";
import { matrixOf } from "./matrix";
import type { QRSVGOptions } from "./types";

export interface Code {
  /** The viewBox's side, margin included. */
  side: number;
  path: string;
  /** Where the picture goes, if there's one and it fits. */
  picture: { at: number; side: number } | null;
}

/** Null when the value is too long for any code. */
export function codeOf({ value, level, shape = "square", picture }: QRSVGOptions): Code | null {
  let cleared = Boolean(picture);
  // Around a picture there must be enough to spare: the most correction, or else the next most.
  let encoded = cleared ? (encode(value, "H") ?? encode(value, "Q")) : null;
  if (cleared && !encoded) {
    warnOnce("qr-picture", "QR: the value is too long to leave room for a picture, so it's drawn without one.");
    cleared = false;
  }
  encoded ??= encode(value, level ?? "M");
  if (!encoded) {
    warnOnce("qr-long", "QR: the value is too long for any QR code.");
    return null;
  }
  const matrix = matrixOf(encoded);
  const hole = cleared ? holeFor(matrix.size) : 0;
  return {
    side: matrix.size + 2 * QUIET,
    path: pathOf(matrix, shape, hole),
    // Half a module of ground between it and the code.
    picture: hole ? { at: QUIET + (matrix.size - hole) / 2 + 0.5, side: hole - 1 } : null,
  };
}
