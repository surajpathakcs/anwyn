import { useRef, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { defaultLabels } from "./labels";
import { filledTo, Star, Words } from "./star";
import { starsIn, wordFor } from "./steps";
import type { RatingProps } from "./types";
import { useRating } from "./use-rating";
import { useSlide } from "./use-slide";

/** A rating to give: a radio for each step, unseen over the stars. */
export function Asked({
  label,
  value,
  defaultValue,
  onValueChange,
  max = 5,
  half = false,
  words,
  mark,
  name,
  required = false,
  disabled = false,
  labels,
  theme = "auto",
  className,
  ...rest
}: Omit<RatingProps, "readOnly">): ReactElement {
  const id = useDomId("anwyn-rating");
  const row = useRef<HTMLDivElement>(null);
  const stars = starsIn(max);
  const { given, press, change } = useRating({ stars: row, value, defaultValue, onValueChange, max: stars, half });
  const { over, handlers } = useSlide();

  const parts = half ? [0.5, 1] : [1];
  const shown = over === null ? given : (over + 1) * parts[0];
  const say = { ...defaultLabels, ...labels };
  const nameOf = (step: number): string => [say.stars(step), words?.[wordFor(words, step)]].filter(Boolean).join(", ");

  return (
    <div {...rest} className={cx("anwyn-rating", className)} data-anwyn-theme={theme}>
      <fieldset
        role="radiogroup"
        className="anwyn-rating-field"
        aria-labelledby={`${id}-label`}
        aria-required={required || undefined}
        disabled={disabled}
      >
        <legend id={`${id}-label`}>{label}</legend>
        <div className="anwyn-rating-row">
          <div ref={row} className="anwyn-rating-stars" style={filledTo(shown)} {...handlers}>
            {Array.from({ length: stars }, (_, i) => (
              <Star key={i} index={i} mark={mark} near={over !== null && Math.ceil(shown ?? 0) === i + 1}>
                {parts.map((part) => {
                  const step = i + part;
                  return (
                    <input
                      key={part}
                      type="radio"
                      name={name ?? id}
                      value={step}
                      data-anwyn-part={half ? part : undefined}
                      checked={step === given}
                      required={required}
                      aria-label={nameOf(step)}
                      onClickCapture={(event) => press(event.currentTarget, step)}
                      onChange={(event) => change(event.currentTarget, step)}
                    />
                  );
                })}
              </Star>
            ))}
          </div>
          <Words words={words} shown={wordFor(words, shown)} />
        </div>
      </fieldset>
    </div>
  );
}
