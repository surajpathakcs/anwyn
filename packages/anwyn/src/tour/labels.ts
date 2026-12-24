import type { TourLabels } from "./types";

export const LABELS: TourLabels = {
  next: "Next",
  back: "Back",
  done: "Done",
  close: "Close",
  count: (n, of) => `${n} of ${of}`,
};
