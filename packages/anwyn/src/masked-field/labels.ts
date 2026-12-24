import type { MaskedFieldLabels } from "./types";

export const words: MaskedFieldLabels = {
  required: "Please fill in this field.",
  incomplete: "This isn't finished yet.",
  refused: (text) => `${text} doesn't fit here`,
};
