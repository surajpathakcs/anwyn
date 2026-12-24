import type { FocusEvent, ReactElement, ReactNode, RefObject } from "react";
import { cx } from "../internal/cx";
import type { AlongHandlers } from "./use-along";
import type { OneProps } from "./types";

interface ShellProps extends Omit<
  OneProps,
  "many" | "options" | "value" | "defaultValue" | "onValueChange" | "name" | "disabled" | "role"
> {
  list: RefObject<HTMLDivElement | null>;
  track: RefObject<HTMLDivElement | null>;
  role: "radiogroup" | "group";
  /** What the list itself listens for. The app's own handlers go to the root. */
  handlers: Partial<AlongHandlers>;
  /** The form field it stands for. */
  field?: string;
  invalid?: boolean;
  children: ReactNode;
  /** What comes after the list. */
  after?: ReactNode;
}

/** The focus a form sends to the group belongs to the option that can take it. */
function hand(event: FocusEvent<HTMLElement>): void {
  if (event.target !== event.currentTarget) return;
  const inside = [...event.currentTarget.querySelectorAll<HTMLElement>("input, button")];
  const stop = inside.find((el) => el.matches("input:checked, button[tabindex='0']"));
  (stop ?? inside.find((el) => !el.matches(":disabled")))?.focus({ preventScroll: true });
}

/** The bed, the list that scrolls in it, and the track that holds the options. */
export function Shell({
  label,
  size = "medium",
  fill = false,
  required = false,
  theme = "auto",
  className,
  list,
  track,
  role,
  field,
  invalid = false,
  children,
  after,
  handlers,
  ...rest
}: ShellProps): ReactElement {
  return (
    <div
      {...rest}
      className={cx("anwyn-toggles", className)}
      data-anwyn-theme={theme}
      data-anwyn-size={size}
      data-anwyn-fill={fill ? "" : undefined}
    >
      <div
        ref={list}
        role={role}
        aria-label={label}
        aria-required={(role === "radiogroup" && required) || undefined}
        aria-invalid={invalid || undefined}
        className="anwyn-toggle-list"
        data-anwyn-field={field}
        tabIndex={field === undefined ? undefined : -1}
        onFocus={hand}
        {...handlers}
      >
        <div ref={track} className="anwyn-toggle-track">
          {children}
        </div>
      </div>
      {after}
    </div>
  );
}
