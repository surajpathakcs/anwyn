"use client";

import type { ComponentPropsWithRef } from "react";
import { cx } from "../internal/cx";

/** Placeholder until Develop is built. Renders an empty root. */
export type DevelopProps = ComponentPropsWithRef<"div">;

/** Placeholder until Develop is built. */
export function Develop({ className, ...rest }: DevelopProps) {
  return <div {...rest} className={cx("anwyn-develop", className)} data-anwyn-stub="" />;
}
