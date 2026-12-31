import { useRef, type CSSProperties, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import type { RadioCardsProps } from "./types";
import { useFrame } from "./use-frame";

/** A few choices as cards, over real radios. The border runs off the one and draws itself round the next. */
export function RadioCards({
  options,
  label,
  value,
  defaultValue,
  onValueChange,
  name,
  columns,
  required,
  form,
  theme = "auto",
  className,
  style,
  ...rest
}: RadioCardsProps): ReactElement {
  const id = useDomId("anwyn-radio-cards");
  const grid = useRef<HTMLDivElement>(null);
  const move = useFrame(grid);

  return (
    <fieldset
      {...rest}
      form={form}
      className={cx("anwyn-radio-cards", className)}
      style={columns ? ({ "--anwyn-choice-columns": columns, ...style } as CSSProperties) : style}
      data-anwyn-theme={theme}
    >
      <legend>{label}</legend>
      <div ref={grid} className="anwyn-radio-cards-grid" data-anwyn-columns={columns ? "" : undefined}>
        {options.map((option, i) => {
          const own = `${id}-${i}`;
          return (
            <label key={option.value} className="anwyn-radio-card">
              <input
                type="radio"
                name={name ?? id}
                form={form}
                value={option.value}
                checked={value === undefined ? undefined : value === option.value}
                defaultChecked={value === undefined ? defaultValue === option.value : undefined}
                disabled={option.disabled}
                required={required}
                aria-labelledby={`${own}-label`}
                aria-describedby={
                  cx(option.hint ? `${own}-hint` : null, option.detail ? `${own}-detail` : null) || undefined
                }
                onChange={() => {
                  onValueChange?.(option.value);
                  move();
                }}
              />
              {option.icon ? (
                <span className="anwyn-radio-card-icon" aria-hidden="true">
                  {option.icon}
                </span>
              ) : null}
              <span id={`${own}-label`} className="anwyn-radio-card-label">
                {option.label}
              </span>
              {option.hint ? (
                <span id={`${own}-hint`} className="anwyn-choice-hint">
                  {option.hint}
                </span>
              ) : null}
              {option.detail ? (
                <span id={`${own}-detail`} className="anwyn-radio-card-detail">
                  {option.detail}
                </span>
              ) : null}
              <span className="anwyn-radio-card-dot" aria-hidden="true" />
            </label>
          );
        })}
        <span className="anwyn-radio-cards-frame" aria-hidden="true" />
        {/* The border is drawn in here on its way to another card. */}
        <svg className="anwyn-radio-cards-ink" aria-hidden="true" focusable="false" />
      </div>
    </fieldset>
  );
}
