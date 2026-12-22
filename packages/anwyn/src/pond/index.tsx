"use client";

import type { ComponentPropsWithRef } from "react";
import { cx } from "../internal/cx";

/** Placeholder until Pond is built. Renders an empty root. */
export type PondProps = ComponentPropsWithRef<"div">;

/** Placeholder until Pond is built. */
export function Pond({ className, ...rest }: PondProps) {
  return <div {...rest} className={cx("anwyn-pond", className)} data-anwyn-stub="" />;
}
