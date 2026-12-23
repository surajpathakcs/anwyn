import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface SkeletonProps extends ComponentPropsWithRef<"div"> {
  /** True while the real thing is on its way. */
  loading: boolean;
  /** Your component. While it loads, give it example content of about the right length: only its shape is seen. */
  children: ReactNode;
  /** What a screen reader hears while it loads. Default "Loading". */
  label?: string;
  /** How long to wait before showing any bars, in milliseconds. Default 0. */
  delay?: number;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
