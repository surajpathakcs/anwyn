import { useState, type ReactElement } from "react";
import { both } from "../internal/both";
import { cx } from "../internal/cx";
import type { ToggleProps } from "./types";

/** One button that is on or off. */
export function Toggle({
  pressed,
  defaultPressed = false,
  onPressedChange,
  theme = "auto",
  className,
  onClick,
  children,
  ...rest
}: ToggleProps): ReactElement {
  const [own, setOwn] = useState(defaultPressed);
  const on = pressed ?? own;
  return (
    <button
      type="button"
      {...rest}
      className={cx("anwyn-toggle", className)}
      data-anwyn-theme={theme}
      aria-pressed={on}
      onClick={both(onClick, () => {
        setOwn(!on);
        onPressedChange?.(!on);
      })}
    >
      <span>{children}</span>
    </button>
  );
}
