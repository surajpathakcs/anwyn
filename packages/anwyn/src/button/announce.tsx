import type { ReactElement } from "react";
import { srOnly } from "../internal/sr-only";
import type { ButtonLabels, ButtonStatus } from "./types";

const LABELS = { idle: "", busy: "Working", done: "Done", failed: "Failed" } as const;

/** Tells screen readers when the work's status changes. */
export function Announce({ status, labels }: { status: ButtonStatus; labels?: ButtonLabels }): ReactElement {
  return (
    <span role="status" style={srOnly}>
      {{ ...LABELS, ...labels }[status]}
    </span>
  );
}
