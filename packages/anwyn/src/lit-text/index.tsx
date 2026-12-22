"use client";

import type { ComponentPropsWithRef } from "react";
import { cx } from "../internal/cx";

/** Placeholder until LitText is built. Renders an empty root. */
export type LitTextProps = ComponentPropsWithRef<"div">;

/** Placeholder until LitText is built. */
export function LitText({ className, ...rest }: LitTextProps) {
  return <div {...rest} className={cx("anwyn-lit", className)} data-anwyn-stub="" />;
}
