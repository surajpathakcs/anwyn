// The body every button shares: a real button or a real link, with the palette, the press and the light on its edge.
import type { ElementType, ReactElement, ReactNode } from "react";
import { cx } from "../internal/cx";
import type { Theme } from "../internal/media";
import type { Action, ButtonStatus, ButtonVariant } from "./types";
import { useGlint } from "./use-glint";

type ShellProps = Action & {
  children: ReactNode;
  variant?: ButtonVariant;
  theme?: Theme;
  state?: ButtonStatus;
};

export function Shell({
  as,
  variant = "solid",
  theme = "auto",
  state = "idle",
  className,
  onPointerEnter,
  onPointerMove,
  ...rest
}: ShellProps): ReactElement {
  // The handlers belong to a button or a link, whichever this is; the light only needs an element.
  const glint = useGlint<HTMLElement>(onPointerEnter, onPointerMove);
  const isLink = rest.href !== undefined;
  const Root: ElementType = isLink ? (as ?? "a") : "button";
  return (
    <Root
      {...(isLink ? null : { type: "button" })}
      {...rest}
      {...glint}
      className={cx("anwyn-button", className)}
      data-anwyn-theme={theme}
      data-anwyn-tone={variant}
      data-anwyn-state={state}
    />
  );
}
