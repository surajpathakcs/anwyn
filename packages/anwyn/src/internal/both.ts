import type { SyntheticEvent } from "react";

/** Runs the app's handler first, then ours, unless the app prevented the default. */
export const both =
  <E extends SyntheticEvent>(theirs: ((event: E) => void) | undefined, ours: (event: E) => void) =>
  (event: E): void => {
    theirs?.(event);
    if (!event.defaultPrevented) ours(event);
  };
