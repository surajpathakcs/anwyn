import type { ReactElement } from "react";
import { cx } from "../internal/cx";
import { Shell } from "./shell";
import type { MorphButtonProps } from "./types";

const bar = <path d="M5 12H19" />;

// Each icon's parts are drawn once; the stylesheet moves them between the two shapes.
const icons: Record<MorphButtonProps["icon"], ReactElement> = {
  menu: (
    <svg viewBox="0 0 24 24" focusable="false">
      {bar}
      {bar}
      {bar}
    </svg>
  ),
  plus: (
    <svg viewBox="0 0 24 24" focusable="false">
      {bar}
      {bar}
    </svg>
  ),
  copy: (
    <svg viewBox="0 0 24 24" focusable="false">
      <rect x="9" y="9" width="10.5" height="10.5" rx="2.5" />
      <path d="M15 5.6A2 2 0 0 0 13 4.5H7A2.5 2.5 0 0 0 4.5 7v6A2 2 0 0 0 5.6 15" />
      <path d="M5.5 12.5 10 17 18.5 7.5" pathLength="1" />
    </svg>
  ),
  play: (
    <>
      <i />
      <i />
    </>
  ),
};

/** An icon button whose icon turns into another: the same strokes move, so nothing blinks. */
export function MorphButton({
  icon,
  pressed,
  label,
  variant = "soft",
  className,
  ...rest
}: MorphButtonProps): ReactElement {
  return (
    <Shell
      // A menu button says expanded instead, if you tell it to.
      aria-pressed={rest["aria-expanded"] === undefined ? pressed : undefined}
      aria-label={label}
      {...rest}
      variant={variant}
      className={cx("anwyn-button-morph", className)}
    >
      <span className="anwyn-button-icon" data-icon={icon} data-pressed={pressed} aria-hidden="true">
        {icons[icon]}
      </span>
    </Shell>
  );
}
