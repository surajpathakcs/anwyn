import { useRef, type FocusEvent, type MouseEvent, type ReactElement, type ReactNode, type RefObject } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { FieldMessage } from "../internal/field-message";
import { useNudge } from "../internal/use-nudge";
import { bring, useWheel } from "./reveal";
import type { OneProps } from "./types";
import type { AlongHandlers } from "./use-along";

interface ShellProps extends Omit<
  OneProps,
  "many" | "options" | "value" | "defaultValue" | "onValueChange" | "name" | "disabled" | "role" | "labels"
> {
  list: RefObject<HTMLDivElement | null>;
  track: RefObject<HTMLDivElement | null>;
  role: "radiogroup" | "group";
  /** What the list itself listens for. The app's own handlers go to the root. */
  handlers: Partial<AlongHandlers>;
  /** The form field it stands for. */
  field?: string;
  children: ReactNode;
  /** What comes after the list. */
  after?: ReactNode;
}

const cellOf = (el: EventTarget): Element | null => (el instanceof Element ? el.closest(".anwyn-toggle-cell") : null);

function onFocus(event: FocusEvent<HTMLElement>): void {
  const list = event.currentTarget;
  if (event.target !== list) {
    // A pressed one waits for its click: moving it now would take it from under the mouse.
    if (event.target.matches(":focus-visible")) bring(list, cellOf(event.target));
    return;
  }
  // The focus a form sends to the group belongs to the option that can take it.
  const inside = [...list.querySelectorAll<HTMLElement>("input, button")];
  const on = inside.find((el) => el.matches("input:checked, button[tabindex='0']"));
  const stop = on ?? inside.find((el) => !el.matches(":disabled"));
  if (!stop) return;
  stop.focus({ preventScroll: true });
  bring(list, cellOf(stop));
}
const onClick = (event: MouseEvent<HTMLElement>): void => bring(event.currentTarget, cellOf(event.target));

/** The bed, the list that scrolls in it, and the track that holds the options. As a field, with words about it. */
export function Shell({
  label,
  showLabel,
  hint,
  error,
  size = "medium",
  fill = false,
  required = false,
  theme = "auto",
  className,
  list,
  track,
  role,
  field,
  children,
  after,
  handlers,
  ...rest
}: ShellProps): ReactElement {
  const id = useDomId("anwyn-toggles");
  const bed = useRef<HTMLDivElement>(null);
  useNudge(bed, error);
  useWheel(list);

  const isTitled = showLabel ?? field !== undefined;
  const isField = isTitled || field !== undefined || Boolean(hint);
  const inBed = (
    <div
      ref={list}
      role={role}
      aria-label={isTitled ? undefined : label}
      aria-labelledby={isTitled ? `${id}-label` : undefined}
      aria-describedby={isField ? (error ? `${id}-error` : hint ? `${id}-hint` : undefined) : undefined}
      aria-required={(role === "radiogroup" && required) || undefined}
      aria-invalid={error ? true : undefined}
      className="anwyn-toggle-list"
      data-anwyn-field={field}
      tabIndex={field === undefined ? undefined : -1}
      onFocus={onFocus}
      onClick={onClick}
      {...handlers}
    >
      <div ref={track} className="anwyn-toggle-track">
        {children}
      </div>
    </div>
  );

  return (
    <div
      {...rest}
      className={cx("anwyn-toggles", className)}
      data-anwyn-theme={theme}
      data-anwyn-size={size}
      data-anwyn-fill={fill ? "" : undefined}
      data-anwyn-kind={isField ? "field" : "bed"}
    >
      {isTitled ? (
        <span id={`${id}-label`} className="anwyn-toggle-title">
          {label}
        </span>
      ) : null}
      {isField ? (
        <div ref={bed} className="anwyn-toggle-bed">
          {inBed}
        </div>
      ) : (
        inBed
      )}
      {after}
      {isField ? <FieldMessage prefix="anwyn-toggle" id={id} hint={hint} error={error} /> : null}
    </div>
  );
}
