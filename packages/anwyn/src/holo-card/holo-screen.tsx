"use client";

import { cx } from "../internal/cx";
import type { HoloScreenProps } from "./types";

/** A panel of small squares for a card's face, with a gradient drifting behind it. Whatever you put on it sits in the middle. */
export function HoloScreen({ background, children, className, style, ...rest }: HoloScreenProps) {
  return (
    <div
      {...rest}
      className={cx("anwyn-hc-screen", className)}
      style={{ ...(background && { "--anwyn-hc-art": background }), ...style }}
    >
      <div className="anwyn-hc-screen-content">{children}</div>
    </div>
  );
}
