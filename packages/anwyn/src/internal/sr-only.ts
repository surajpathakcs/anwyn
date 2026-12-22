import type { CSSProperties } from "react";

/** Visually hidden but read by screen readers. Works without any stylesheet. */
export const srOnly: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: "hidden",
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- legacy clip is kept for old browsers alongside clipPath
  clip: "rect(0 0 0 0)",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
  border: 0,
};
