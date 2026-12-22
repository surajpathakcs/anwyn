import type { ReactElement } from "react";
import { cx } from "../internal/cx";
import { Shell } from "./shell";
import type { ExpandButtonProps } from "./types";

/** An icon that opens to show its words when it's pointed at or focused. On touch screens it stays open. */
export function ExpandButton({ icon, children, className, ...rest }: ExpandButtonProps): ReactElement {
  return (
    <Shell {...rest} className={cx("anwyn-button-expand", className)}>
      <span className="anwyn-button-icon" aria-hidden="true">
        {icon}
      </span>
      <span className="anwyn-button-drawer">
        <span>{children}</span>
      </span>
    </Shell>
  );
}
