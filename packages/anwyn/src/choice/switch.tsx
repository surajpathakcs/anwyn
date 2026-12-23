import { useRef, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { useMergedRefs } from "../internal/ref";
import type { SwitchProps } from "./types";
import { useDrag } from "./use-drag";
import { Words } from "./words";

/** An on/off control over a real checkbox. Its thumb stretches as it goes, and can be dragged. */
export function Switch({
  label,
  hint,
  theme = "auto",
  id: ownId,
  className,
  style,
  ref,
  "aria-describedby": describedBy,
  ...rest
}: SwitchProps): ReactElement {
  const madeId = useDomId("anwyn-switch");
  const id = ownId ?? madeId;
  const input = useRef<HTMLInputElement>(null);
  const setInput = useMergedRefs(ref, input);
  const drag = useDrag(input);

  return (
    <div className={cx("anwyn-switch", className)} style={style} data-anwyn-theme={theme}>
      <Words id={id} label={label} hint={hint} />
      <span className="anwyn-switch-control">
        <input
          {...rest}
          ref={setInput}
          id={id}
          type="checkbox"
          role="switch"
          aria-describedby={cx(describedBy, hint ? `${id}-hint` : null) || undefined}
        />
        <label htmlFor={id} className="anwyn-switch-face" aria-hidden="true" {...drag}>
          <span className="anwyn-switch-fill" />
          <span className="anwyn-switch-thumb" />
        </label>
      </span>
    </div>
  );
}
