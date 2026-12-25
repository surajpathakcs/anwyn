import type { ComponentPropsWithRef } from "react";
import type { Theme } from "../internal/media";

/** How much of a code can be lost and still be read: about 7, 15, 25 and 30 in a hundred. */
export type QRLevel = "L" | "M" | "Q" | "H";

export interface QRSVGOptions {
  /** What the code says: a link, a number, any text. Digits and capitals are packed tighter than the rest. */
  value: string;
  /** How much damage it can bear. More takes more modules. Default "M", and "H" with a picture. */
  level?: QRLevel;
  /** "round" joins neighbouring modules into soft shapes. Default "square". */
  shape?: "square" | "round";
  /** The code's colour. Keep it much darker than the ground. */
  colour?: string;
  /** What it's printed on, quiet margin and all. */
  ground?: string;
  /** A picture for the middle, as a URL. It gets a square cleared for it, small enough to be read around. */
  picture?: string;
  /** What screen readers call it. Default: "QR code:" and the value. */
  label?: string;
}

export interface QRProps extends QRSVGOptions, Omit<ComponentPropsWithRef<"div">, "children" | "color"> {
  /** Which palette it uses. The code stays dark on light in both; dark only softens the paper. Default "auto". */
  theme?: Theme;
}
