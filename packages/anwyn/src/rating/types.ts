import type { ComponentPropsWithRef, ReactElement } from "react";
import type { Theme } from "../internal/media";

/** What screen readers hear. Pass your own to translate it. */
export interface RatingLabels {
  /** Names one step. Default "1 star", "2 stars". */
  stars: (value: number) => string;
  /** Says a rating that is only shown. Default "4.3 out of 5". */
  outOf: (value: number, max: number) => string;
  /** Says that there's nothing to show yet. Default "Not rated". */
  none: string;
}

/** `className`, `style`, `ref` and all other props go to the root `<div>`. */
export interface RatingProps extends Omit<ComponentPropsWithRef<"div">, "children" | "defaultValue" | "onChange"> {
  /** The question, shown above the stars. With `readOnly` it isn't shown, and names the picture instead. */
  label: string;
  /** What is given, if you keep track of it yourself. null is none. */
  value?: number | null;
  /** What is given to start with. Default none. */
  defaultValue?: number | null;
  /** Called with what was given, or null when it was taken back. */
  onValueChange?: (value: number | null) => void;
  /** How many stars, 1 to 100. Default 5. */
  max?: number;
  /** Lets half a star be given. Default false. */
  half?: boolean;
  /** Only shows the rating, to any part of a star. A form isn't sent it. Default false. */
  readOnly?: boolean;
  /** A word for each star, from the first. It is shown beside them, and said. */
  words?: readonly string[];
  /** A picture in place of the star: an svg of one closed shape, with no colours of its own. */
  mark?: ReactElement;
  /** The name it is sent under in a form. Made up if left out. */
  name?: string;
  /** Something must be given before the form is sent. Default false. */
  required?: boolean;
  /** Default false. */
  disabled?: boolean;
  /** What screen readers hear, if not the English. */
  labels?: Partial<RatingLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
