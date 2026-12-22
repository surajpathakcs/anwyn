"use client";

import type { ComponentPropsWithRef } from "react";
import { cx } from "../internal/cx";

/** Placeholder until Dust is built. Renders an empty root. */
export type DustProps = ComponentPropsWithRef<"div">;

/** Placeholder until Dust is built. */
export function Dust({ className, ...rest }: DustProps) {
  return <div {...rest} className={cx("anwyn-dust", className)} data-anwyn-stub="" />;
}
