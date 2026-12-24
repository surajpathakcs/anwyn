import type { FormLabels } from "./types";

export const defaultLabels: FormLabels = {
  sending: "Sending",
  sent: "Sent",
  again: "Try again",
  failed: "That didn't send. Please try again.",
  look: (count) => (count === 1 ? "1 thing to look at" : `${count} things to look at`),
  back: "Back",
  next: "Next",
  step: (step, total) => `Step ${step} of ${total}`,
};
