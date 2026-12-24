import type { NumberFieldLabels, TextAreaLabels } from "./types";

export const textAreaLabels: TextAreaLabels = { left: (n) => `${n} left` };

export const numberLabels: Required<NumberFieldLabels> = {
  less: "Less",
  more: "More",
  required: "Please fill in this field.",
};
