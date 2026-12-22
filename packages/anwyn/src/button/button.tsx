"use client";

import type { ElementType, MouseEvent, ReactElement } from "react";
import { useFormStatus } from "react-dom";
import { cx } from "../internal/cx";
import { srOnly } from "../internal/sr-only";
import { Mark } from "./mark";
import type { ButtonProps, LinkButtonProps, PressButtonProps } from "./types";
import { useGlint } from "./use-glint";
import { useWork } from "./use-work";

const LABELS = { idle: "", busy: "Working", done: "Done", failed: "Failed" } as const;

const isPromise = (value: unknown): value is PromiseLike<unknown> =>
  typeof (value as PromiseLike<unknown> | null | undefined)?.then === "function";

function PressButton({
  children,
  tone = "solid",
  theme = "auto",
  status,
  labels,
  type = "button",
  className,
  onClick,
  onPointerEnter,
  onPointerMove,
  ...rest
}: PressButtonProps): ReactElement {
  const glint = useGlint(onPointerEnter, onPointerMove);
  const work = useWork();
  const form = useFormStatus();

  const submitting = type === "submit" && form.pending;
  const shown = status ?? (submitting ? "busy" : work.status);

  const press = (event: MouseEvent<HTMLButtonElement>): void => {
    // Busy, not disabled: it keeps the keyboard's focus, but a second press does nothing, submitting included.
    if (shown === "busy" || work.running.current) {
      event.preventDefault();
      return;
    }
    const result = onClick?.(event);
    if (isPromise(result)) work.follow(result);
  };

  return (
    <>
      <button
        {...rest}
        {...glint}
        type={type}
        className={cx("anwyn-button", className)}
        data-anwyn-theme={theme}
        data-anwyn-tone={tone}
        data-anwyn-state={shown}
        aria-disabled={shown === "busy" ? true : rest["aria-disabled"]}
        onClick={press}
      >
        <span className="anwyn-button-words">{children}</span>
        <Mark />
      </button>
      <span role="status" style={srOnly}>
        {{ ...LABELS, ...labels }[shown]}
      </span>
    </>
  );
}

function LinkButton({
  children,
  tone = "solid",
  theme = "auto",
  as,
  className,
  onPointerEnter,
  onPointerMove,
  ...rest
}: LinkButtonProps): ReactElement {
  const glint = useGlint(onPointerEnter, onPointerMove);
  const Link: ElementType = as ?? "a";
  return (
    <Link
      {...rest}
      {...glint}
      className={cx("anwyn-button", className)}
      data-anwyn-theme={theme}
      data-anwyn-tone={tone}
      data-anwyn-state="idle"
    >
      <span className="anwyn-button-words">{children}</span>
    </Link>
  );
}

/**
 * A button with a soft edge that catches the light, and a press you can feel. Return a promise from `onClick` and it
 * shows the work without changing size. Give it an `href` and it's a link.
 */
export function Button(props: ButtonProps): ReactElement {
  return props.href === undefined ? <PressButton {...props} /> : <LinkButton {...props} />;
}
