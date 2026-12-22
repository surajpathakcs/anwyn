import type { ReactElement } from "react";
import { cx } from "../internal/cx";
import { Shell } from "./shell";
import type { GlassButtonProps } from "./types";

/** A pane of frosted glass, for a button that sits on a photograph or a video. */
export function GlassButton({ children, className, ...rest }: GlassButtonProps): ReactElement {
  return (
    <Shell {...rest} theme="light" className={cx("anwyn-button-glass", className)}>
      <span className="anwyn-button-words">{children}</span>
    </Shell>
  );
}
