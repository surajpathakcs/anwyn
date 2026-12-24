import type { ReactElement } from "react";
import type { AlertTone } from "./types";

/** Each has its own outline: a circle, a tick that leaves its circle, a triangle, an octagon. */
const DRAWN: Record<AlertTone, string> = {
  info: "M10 2.75a7.25 7.25 0 1 1 0 14.5 7.25 7.25 0 0 1 0-14.5M10 9.25v4.25M10 6.5v.01",
  good: "M17.1 8.6A7.25 7.25 0 1 1 13.4 3.6M7.25 9.5l2.6 2.6L17 4.75",
  warn: "M8.72 3.5 2.4 14.4a1.5 1.5 0 0 0 1.3 2.25h12.6a1.5 1.5 0 0 0 1.3-2.25L11.28 3.5a1.48 1.48 0 0 0-2.56 0ZM10 7.75v3.5M10 14v.01",
  bad: "M7 2.75h6L17.25 7v6L13 17.25H7L2.75 13V7ZM10 6.5v4.25M10 13.5v.01",
};

export const Icon = ({ tone }: { tone: AlertTone }): ReactElement => (
  <svg viewBox="0 0 20 20">
    <path d={DRAWN[tone]} />
  </svg>
);
