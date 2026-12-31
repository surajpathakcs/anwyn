// The body every button shares: a real button or a real link, with the palette, the press and the light on its edge.
import type { ElementType, ReactElement, ReactNode } from "react";
import { cx } from "../internal/cx";
import { Linked } from "../internal/linked";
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
  render,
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
  const isLink = render !== undefined || rest.href !== undefined;
  const Root = (isLink ? Linked : "button") as ElementType;
  return (
    <Root
      {...(isLink ? { with: render ?? as ?? "a" } : { type: "button" })}
      {...rest}
      {...glint}
      className={cx("anwyn-button", className)}
      data-anwyn-theme={theme}
      data-anwyn-tone={variant}
      data-anwyn-state={state}
    />
  );
}
