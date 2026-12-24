import { prefersReducedMotion } from "./media";

/** What a field does with a character it can't take: it shakes its head, or only dims for a moment. */
export function refuse(field: HTMLElement | null): void {
  if (!field || !("animate" in field)) return;
  if (prefersReducedMotion()) field.animate({ opacity: ["1", "0.6", "1"] }, { duration: 200, easing: "ease-out" });
  else field.animate({ translate: ["0", "-2px", "1.5px", "0"] }, { duration: 200, easing: "ease-out" });
}
