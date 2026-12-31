import type { ReactElement } from "react";
import { cx } from "../internal/cx";
import { Shell } from "./shell";
import type { ExpandButtonProps, WithRender } from "./types";

/** An icon that opens to show its words when it's pointed at or focused. On touch screens it stays open. */
export function ExpandButton(props: WithRender<ExpandButtonProps>): ReactElement;
export function ExpandButton(props: ExpandButtonProps): ReactElement;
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
