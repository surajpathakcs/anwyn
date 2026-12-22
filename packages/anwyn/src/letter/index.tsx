"use client";

import type { ComponentPropsWithRef } from "react";
import { cx } from "../internal/cx";

/** Placeholder until Letter is built. Renders an empty root. */
export type LetterProps = ComponentPropsWithRef<"div">;

/** Placeholder until Letter is built. */
export function Letter({ className, ...rest }: LetterProps) {
  return <div {...rest} className={cx("anwyn-letter", className)} data-anwyn-stub="" />;
}
