import { useRef, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { useIsoLayoutEffect, useMergedRefs } from "../internal/ref";
import type { CheckboxProps } from "./types";
import { Words } from "./words";

/** A real checkbox whose tick is drawn, and whose dash bends into the tick. */
export function Checkbox({
  label,
  hint,
  indeterminate = false,
  theme = "auto",
  id: ownId,
  className,
  style,
  ref,
  onChange,
  "aria-describedby": describedBy,
  ...rest
}: CheckboxProps): ReactElement {
  const madeId = useDomId("anwyn-checkbox");
  const id = ownId ?? madeId;
  const input = useRef<HTMLInputElement>(null);
  const setInput = useMergedRefs(ref, input);

  // It is only a property, and a click clears it, so it is set again after every render.
  useIsoLayoutEffect(() => {
    if (input.current) input.current.indeterminate = indeterminate;
  });

  return (
    <div
      className={cx("anwyn-checkbox", className)}
      style={style}
      data-anwyn-theme={theme}
      data-anwyn-mixed={indeterminate ? "" : undefined}
    >
      <span className="anwyn-checkbox-control">
        <input
          {...rest}
          ref={setInput}
          id={id}
          type="checkbox"
          onChange={(event) => {
            onChange?.(event);
            // The click cleared it, and there may be no render to set it again.
            event.currentTarget.indeterminate = indeterminate;
          }}
          aria-describedby={cx(describedBy, hint ? `${id}-hint` : null) || undefined}
        />
        <svg className="anwyn-checkbox-box" viewBox="0 0 20 20" aria-hidden="true">
          {/* CSS morphs the shape where it can; the attribute is for where it can't. */}
          <path d={indeterminate ? "M5.5 10 9 10 14.5 10" : "M5 10.4 8.5 13.8 15 6.8"} pathLength={1} />
        </svg>
      </span>
      <Words id={id} label={label} hint={hint} />
    </div>
  );
}
