import type { PhoneFieldLabels } from "./types";

export const words: PhoneFieldLabels = {
  country: "Country",
  search: "Name or code",
  empty: "Nothing found",
  results: (count) => (count === 1 ? "1 country" : `${count} countries`),
  required: "Please fill in this field.",
  incomplete: "This number isn't complete.",
  long: "This number is too long.",
  elsewhere: "Numbers from there can't be used here.",
  changed: (country) => `Country: ${country}`,
  refused: (character) => `${character} doesn't fit here`,
};
