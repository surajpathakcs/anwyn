export interface AlertLabels {
  /** The close button. Default "Close". */
  close: string;
  /** Said before the message, for whoever can't see its icon. Default "Note". */
  info: string;
  /** Default "Done". */
  good: string;
  /** Default "Warning". */
  warn: string;
  /** Default "Problem". */
  bad: string;
}

export const LABELS: AlertLabels = {
  close: "Close",
  info: "Note",
  good: "Done",
  warn: "Warning",
  bad: "Problem",
};
