import type { RatingLabels } from "./types";

export const defaultLabels: RatingLabels = {
  stars: (value) => (value === 1 ? "1 star" : `${value} stars`),
  outOf: (value, max) => `${value} out of ${max}`,
  none: "Not rated",
};
