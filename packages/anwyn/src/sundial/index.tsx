"use client";

import type { ComponentPropsWithRef } from "react";
import { cx } from "../internal/cx";

/** Placeholder until Sundial is built. Renders an empty root. */
export type SundialProps = ComponentPropsWithRef<"div">;

/** Placeholder until Sundial is built. */
export function Sundial({ className, ...rest }: SundialProps) {
  return <div {...rest} className={cx("anwyn-sundial", className)} data-anwyn-stub="" />;
}
