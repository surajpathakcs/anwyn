import type { ReactElement, ReactNode } from "react";

const up = (
  <svg viewBox="0 0 24 24" focusable="false">
    <path d="M7.5 16.5 16.5 7.5M8.5 7.5h8v8" />
  </svg>
);

/** An icon in a disc, and its twin that follows when it flies out. Default: an arrow. */
export function Disc({ icon = up }: { icon?: ReactNode }): ReactElement {
  return (
    <span className="anwyn-button-disc" aria-hidden="true">
      <span>{icon}</span>
      <span>{icon}</span>
    </span>
  );
}
