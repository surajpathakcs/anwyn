import type { ReactElement } from "react";
import { cx } from "../internal/cx";
import { defaultLabels } from "./labels";
import { filledTo, Star, Words } from "./star";
import { starsIn, toShown, wordFor } from "./steps";
import type { RatingProps } from "./types";

type ShownProps = Omit<RatingProps, "readOnly" | "onValueChange" | "half" | "name" | "required" | "disabled">;

/** A rating to look at: one picture, with a name. */
export function Shown({
  label,
  value,
  defaultValue,
  max = 5,
  words,
  mark,
  labels,
  theme = "auto",
  className,
  ...rest
}: ShownProps): ReactElement {
  const stars = starsIn(max);
  const shown = toShown(value === undefined ? defaultValue : value, stars);
  const say = { ...defaultLabels, ...labels };
  const word = wordFor(words, shown && Math.round(shown));
  const said = [shown === null ? say.none : say.outOf(shown, stars), words?.[word]].filter(Boolean).join(", ");
  return (
    <div
      role="img"
      aria-label={`${label}: ${said}`}
      {...rest}
      className={cx("anwyn-rating", className)}
      data-anwyn-theme={theme}
      data-anwyn-shown=""
    >
      <span className="anwyn-rating-row">
        <span className="anwyn-rating-stars" style={filledTo(shown)}>
          {Array.from({ length: stars }, (_, i) => (
            <Star key={i} index={i} mark={mark} />
          ))}
        </span>
        <Words words={words} shown={word} />
      </span>
    </div>
  );
}
