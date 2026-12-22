import type { ComponentPropsWithRef } from "react";

export interface CounterProps extends Omit<ComponentPropsWithRef<"span">, "children"> {
  /** The number to show. Change it and the digits roll to the new one. */
  value: number;
  /** Shown until it comes into view, when it rolls to `value`. Left out, it starts at `value`. */
  from?: number;
  /** How to write it, as for `Intl.NumberFormat`: currency, percent, units, decimals. */
  format?: Intl.NumberFormatOptions;
  /** Whose way of writing numbers to use, such as "en-GB" or "ne-NP". Default "en-US". */
  locale?: string;
}
