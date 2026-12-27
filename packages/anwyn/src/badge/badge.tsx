import { useRef, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { useMergedRefs } from "../internal/ref";
import { Roll } from "./roll";
import type { BadgeProps } from "./types";
import { useRemove } from "./use-remove";

/** A small word of status. When it changes, its words roll from the old to the new and its width goes with them. */
export function Badge({
  children,
  tone = "neutral",
  variant = "soft",
  dot = false,
  pulse = false,
  count,
  max = 99,
  onRemove,
  removeLabel,
  announce = false,
  theme = "auto",
  className,
  ref,
  ...rest
}: BadgeProps): ReactElement {
  const id = useDomId("anwyn-badge");
  const root = useRef<HTMLSpanElement>(null);
  const merged = useMergedRefs(root, ref);
  const remove = useRemove(root, onRemove);
  const words = children !== undefined && children !== null && children !== "" && typeof children !== "boolean";

  return (
    <span
      {...rest}
      ref={merged}
      className={cx("anwyn-badge", className)}
      data-anwyn-theme={theme}
      data-anwyn-tone={tone}
      data-anwyn-look={variant}
    >
      {dot || pulse ? (
        <span className="anwyn-badge-dot" data-anwyn-pulse={pulse ? "" : undefined} aria-hidden="true" />
      ) : null}
      <span role={announce ? "status" : undefined}>
        {words ? <Roll id={`${id}-words`}>{children}</Roll> : null}
        {/* A space for whoever hears it; the eye has the margin. */}
        {words && count !== undefined ? <span className="anwyn-badge-space"> </span> : null}
        {count === undefined ? null : <Roll value={count}>{count > max ? `${max}+` : count}</Roll>}
      </span>
      {onRemove ? (
        <button
          type="button"
          id={`${id}-remove`}
          className="anwyn-badge-remove"
          aria-label={removeLabel ?? "Remove"}
          aria-labelledby={removeLabel === undefined && words ? `${id}-remove ${id}-words` : undefined}
          // A press by key counts no clicks.
          onClick={(event) => remove(event.detail > 0)}
          onKeyDown={(event) => {
            if (event.key !== "Backspace" && event.key !== "Delete") return;
            event.preventDefault();
            // A key held down takes one, not the whole row.
            if (!event.repeat) remove(false);
          }}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
        </button>
      ) : null}
    </span>
  );
}
