import { useId } from "react";

/** A unique id safe to use in CSS `url(#...)` and selectors: `${prefix}-${sanitised useId}`. */
export function useDomId(prefix: string): string {
  return `${prefix}-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
}
