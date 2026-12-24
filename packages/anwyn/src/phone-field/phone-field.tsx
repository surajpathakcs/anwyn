import { useRef, type ReactElement } from "react";
import { both } from "../internal/both";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { FieldMessage } from "../internal/field-message";
import { FormValue } from "../internal/form-value";
import { useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { useNudge } from "../internal/use-nudge";
import { CountryButton } from "./country-button";
import { words } from "./labels";
import type { PhoneFieldProps } from "./types";
import { usePhone } from "./use-phone";

/** A telephone number, typed or pasted in any way of writing it, and written as its country writes it. */
export function PhoneField({
  label,
  value,
  defaultValue,
  onValueChange,
  country: startingCountry,
  countries,
  favourites,
  locale,
  hint,
  error,
  labels: ownLabels,
  theme = "auto",
  name,
  required,
  id: ownId,
  className,
  style,
  ref,
  onKeyDown,
  onBlur,
  onCompositionEnd,
  onDragEnd,
  "aria-describedby": describedBy,
  ...rest
}: PhoneFieldProps): ReactElement {
  const madeId = useDomId("anwyn-phone");
  const id = ownId ?? madeId;
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const setInput = useMergedRefs(ref, input);
  const labels = { ...words, ...ownLabels };
  const phone = usePhone(input, box, {
    value,
    defaultValue,
    onValueChange,
    country: startingCountry,
    countries,
    required,
    locale,
    labels,
  });
  const { country, field, news } = phone;
  useNudge(box, error);

  return (
    <div className={cx("anwyn-phone", className)} style={style} data-anwyn-theme={theme}>
      <div
        ref={box}
        className="anwyn-phone-field"
        data-anwyn-invalid={error ? "" : undefined}
        onPointerDown={(event) => {
          const x = event.clientX - event.currentTarget.getBoundingClientRect().left;
          event.currentTarget.style.setProperty("--anwyn-phone-x", `${x}px`);
        }}
      >
        <CountryButton
          id={`${id}-country`}
          country={country}
          countries={countries}
          favourites={favourites}
          disabled={(rest.disabled ?? false) || (rest.readOnly ?? false)}
          box={box}
          input={input}
          ownLocale={locale}
          labels={labels}
          onPick={phone.pick}
        />
        <div className="anwyn-phone-middle">
          <label htmlFor={id}>{label}</label>
          {/* Numbers run from left to right on any page. */}
          <div className="anwyn-phone-line" dir="ltr">
            {phone.isApart ? (
              <span
                className="anwyn-phone-prefix"
                aria-hidden="true"
                onMouseDown={(event) => {
                  event.preventDefault();
                  input.current?.focus();
                }}
              >
                +{country?.code}
              </span>
            ) : null}
            <input
              aria-invalid={error ? true : undefined}
              autoComplete="tel"
              {...rest}
              ref={setInput}
              id={id}
              type="tel"
              data-anwyn-field={name}
              value={field.text}
              aria-required={required ? true : undefined}
              aria-describedby={cx(describedBy, error ? `${id}-error` : hint ? `${id}-hint` : null) || undefined}
              onChange={field.onChange}
              onKeyDown={both(onKeyDown, field.onKeyDown)}
              onCompositionEnd={both(onCompositionEnd, field.onCompositionEnd)}
              onDragEnd={both(onDragEnd, field.onDragEnd)}
              onBlur={both(onBlur, phone.settle)}
            />
          </div>
        </div>
        <span className="anwyn-phone-ring" aria-hidden="true" />
      </div>
      {name ? (
        <FormValue
          {...phone.held}
          name={name}
          form={rest.form}
          disabled={rest.disabled}
          autoComplete={rest.autoComplete}
        />
      ) : null}
      <span aria-live="polite" style={{ ...srOnly, margin: 0 }}>
        {news ? <span key={news.count}>{news.text}</span> : null}
      </span>
      <FieldMessage prefix="anwyn-phone" id={id} hint={hint} error={error} />
    </div>
  );
}
