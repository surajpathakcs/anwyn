import type { SignatureLabels } from "./types";

export const signatureLabels: SignatureLabels = {
  hint: "Sign here",
  undo: "Undo",
  clear: "Clear",
  type: "Type it instead",
  draw: "Draw it instead",
  typed: "Your name",
  signed: (n) => `Signed, ${n} ${n === 1 ? "stroke" : "strokes"}`,
  empty: "Not signed",
  required: "Please sign here.",
};
