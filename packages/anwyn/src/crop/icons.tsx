import type { ReactElement } from "react";

const Icon = ({ d, size }: { d: string; size: "small" | "large" | "button" }): ReactElement => (
  <svg
    className={`anwyn-crop-icon anwyn-crop-icon-${size}`}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path d={d} />
  </svg>
);

const PHOTO =
  "M3 2.75h10a1 1 0 0 1 1 1v8.500a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-8.500a1 1 0 0 1 1-1zM2.500 11.500 6 8l2.500 2.500L10.500 8.500l3 3";

export const PhotoIcon = ({ size }: { size: "small" | "large" }): ReactElement => <Icon d={PHOTO} size={size} />;
export const TurnIcon = (): ReactElement => (
  <Icon d="M13.250 7A5.250 5.250 0 1 0 12 11.400M13.500 3v4h-4" size="button" />
);
