import type { PointerEvent } from "react";

/** Tells the outline where the field was touched, so it can be drawn outwards from there. */
export function point(event: PointerEvent<HTMLElement>): void {
  const x = event.clientX - event.currentTarget.getBoundingClientRect().left;
  event.currentTarget.style.setProperty("--anwyn-field-x", `${x}px`);
}
