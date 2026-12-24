import { useRef, useState, type ReactElement } from "react";
import { both } from "../internal/both";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { useMergedRefs } from "../internal/ref";
import { countOf } from "./count";
import { Message } from "./message";
import { Reveal, useReveal } from "./reveal";
import type { InputProps } from "./types";
import { useNudge } from "../internal/use-nudge";

const names = { show: "Show password", hide: "Hide password" };

/** A text field whose label lies inside it and steps aside, and whose outline is drawn from where you touched it. */
export function Input({
  label,
  hint,
  error,
  valid = false,
  icon,
  labels = names,
  theme = "auto",
  id: ownId,
  type = "text",
  className,
  style,
  ref,
  placeholder = " ",
  onPointerDown,
  onBlur,
  onChange,
  "aria-describedby": describedBy,
  ...rest
}: InputProps): ReactElement {
  const madeId = useDomId("anwyn-input");
  const id = ownId ?? madeId;
  const field = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const setInput = useMergedRefs(ref, input);
  const [typed, setTyped] = useState(String(rest.defaultValue ?? "").length);
  const [shown, toggle] = useReveal(input);
  useNudge(field, error);

  const secret = type === "password";
  const ticked = valid && !error;
  const used = rest.value === undefined ? typed : String(rest.value).length;
  const count = hint && rest.maxLength ? countOf(used, rest.maxLength) : null;

  return (
    <div className={cx("anwyn-input", className)} style={style} data-anwyn-theme={theme}>
      <div
        ref={field}
        className="anwyn-input-field"
        data-anwyn-invalid={error ? "" : undefined}
        data-anwyn-valid={ticked ? "" : undefined}
        data-anwyn-icon={icon ? "" : undefined}
        data-anwyn-secret={secret ? "" : undefined}
      >
        <input
          aria-invalid={error ? true : undefined}
          {...rest}
          ref={setInput}
          id={id}
          type={secret && shown ? "text" : type}
          // The label rests while the placeholder is showing, so there must always be one.
          placeholder={placeholder === "" ? " " : placeholder}
          aria-describedby={cx(describedBy, error ? `${id}-error` : hint ? `${id}-hint` : null) || undefined}
          onPointerDown={both(onPointerDown, (event) => {
            const x = event.clientX - event.currentTarget.getBoundingClientRect().left;
            event.currentTarget.parentElement?.style.setProperty("--anwyn-input-x", `${x}px`);
          })}
          onBlur={both(onBlur, (event) => event.currentTarget.parentElement?.style.removeProperty("--anwyn-input-x"))}
          onChange={both(onChange, (event) => setTyped(event.currentTarget.value.length))}
        />
        <label htmlFor={id}>{label}</label>
        {icon ? (
          <span className="anwyn-input-icon" aria-hidden="true">
            {icon}
          </span>
        ) : null}
        <svg className="anwyn-input-tick" viewBox="0 0 20 20" aria-hidden="true">
          <path d="M4.5 10.5 8.4 14.4 15.5 6" pathLength={1} />
        </svg>
        {secret ? (
          <Reveal shown={shown} onToggle={toggle} controls={id} labels={labels} disabled={rest.disabled} />
        ) : null}
        <span className="anwyn-input-ring" aria-hidden="true" />
      </div>
      <div className="anwyn-input-below">
        <Message id={id} hint={hint} error={error} />
        {count ? (
          <span className="anwyn-input-count" data-anwyn-near={count.near ? "" : undefined}>
            {count.text}
          </span>
        ) : null}
      </div>
    </div>
  );
}
