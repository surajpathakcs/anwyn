import type { MouseEvent, ReactElement } from "react";
import { flushSync } from "react-dom";
import { cx } from "../internal/cx";
import { nightfall } from "./nightfall";
import type { ThemeSwitchProps } from "./types";

/**
 * Turns your site dark and light. Its sun becomes a moon, and night spreads over the page from where it stands. In the
 * morning the night goes back the way it came.
 */
export function ThemeSwitch({
  dark,
  onDarkChange,
  label = "Dark mode",
  className,
  onClick,
  ...rest
}: ThemeSwitchProps): ReactElement {
  const turn = (event: MouseEvent<HTMLButtonElement>): void => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    nightfall(event.currentTarget, !dark, () => flushSync(() => onDarkChange(!dark)));
  };
  return (
    <button
      type="button"
      aria-label={label}
      {...rest}
      role="switch"
      aria-checked={dark}
      className={cx("anwyn-theme", className)}
      onClick={turn}
    >
      <span className="anwyn-theme-stars" />
      <span className="anwyn-theme-light" />
    </button>
  );
}
