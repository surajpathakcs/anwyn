// Which keys a phone shows for a number.
import { useHydrated } from "./hydrated";

/**
 * Whatever may go below nothing needs a minus. An iPhone's number pads have none, so there it's the letters, with the
 * digits and the minus one press away. Android leaves it off "decimal" but has it, and the point, on "numeric".
 */
export function useKeypad(min?: number): "decimal" | "numeric" | "text" {
  const isHydrated = useHydrated();
  if (min !== undefined && min >= 0) return "decimal";
  return isHydrated && /iPhone|iPod/.test(navigator.userAgent) ? "text" : "numeric";
}
