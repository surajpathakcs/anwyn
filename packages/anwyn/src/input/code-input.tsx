import { useRef, type CSSProperties, type ReactElement } from "react";
import { both } from "../internal/both";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { clamp } from "../internal/math";
import { useMergedRefs } from "../internal/ref";
import { Message } from "./message";
import type { CodeInputProps } from "./types";
import { useCode } from "./use-code";
import { useNudge } from "../internal/use-nudge";

/**
 * A one-time code in cells. There is one real input over them all, so pasting, autofill and screen readers work as they
 * do anywhere else.
 */
export function CodeInput({
  label,
  length: asked = 6,
  value,
  defaultValue,
  onValueChange,
  onComplete,
  error,
  theme = "auto",
  id: ownId,
  className,
  style,
  ref,
  onChange,
  onBeforeInput,
  onPaste,
  onKeyDown,
  onMouseDown,
  onSelect,
  onFocus,
  onBlur,
  "aria-describedby": describedBy,
  ...rest
}: CodeInputProps): ReactElement {
  const length = clamp(Math.round(asked) || 6, 1, 12);
  const madeId = useDomId("anwyn-code");
  const id = ownId ?? madeId;
  const field = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const setInput = useMergedRefs(ref, input);
  const { code, range, from, on } = useCode(input, length, { value, defaultValue, onValueChange, onComplete });
  useNudge(field, error);

  const many = range !== null && range[1] - range[0] > 1;
  const active = Math.min(range?.[0] ?? code.length, code.length, length - 1);

  return (
    <div className={cx("anwyn-input", className)} style={style} data-anwyn-theme={theme}>
      <label className="anwyn-input-title" htmlFor={id}>
        {label}
      </label>
      {/* A code reads from left to right in every language. */}
      <div
        ref={field}
        dir="ltr"
        className="anwyn-input-cells"
        data-anwyn-invalid={error ? "" : undefined}
        data-anwyn-focus={range && !many ? "" : undefined}
        style={{ "--anwyn-input-length": length, "--anwyn-input-at": active } as CSSProperties}
      >
        {Array.from({ length }, (_, i) => (
          <span
            key={i}
            className="anwyn-input-cell"
            aria-hidden="true"
            data-anwyn-held={many && i >= range[0] && i < range[1] ? "" : undefined}
          >
            {i < code.length ? (
              <span key={code[i]} style={{ transitionDelay: `${Math.max(0, i - from) * 30}ms` }}>
                {code[i]}
              </span>
            ) : range && i === active ? (
              <i />
            ) : null}
          </span>
        ))}
        <span className="anwyn-input-ring" aria-hidden="true" />
        <input
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern={`[0-9]{${length}}`}
          aria-invalid={error ? true : undefined}
          {...rest}
          ref={setInput}
          id={id}
          type="text"
          value={code}
          aria-describedby={cx(describedBy, error ? `${id}-error` : null) || undefined}
          onChange={both(onChange, on.onChange)}
          onBeforeInput={both(onBeforeInput, on.onBeforeInput)}
          onPaste={both(onPaste, on.onPaste)}
          onKeyDown={both(onKeyDown, on.onKeyDown)}
          onMouseDown={both(onMouseDown, on.onMouseDown)}
          onSelect={both(onSelect, on.onSelect)}
          onFocus={both(onFocus, on.onFocus)}
          onBlur={both(onBlur, on.onBlur)}
        />
      </div>
      <Message id={id} error={error} />
    </div>
  );
}
