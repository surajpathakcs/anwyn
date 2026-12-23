import { useCallback, useSyncExternalStore } from "react";

/** "auto" follows the visitor's system setting. */
export type Theme = "auto" | "light" | "dark";
export type Scheme = "light" | "dark";

export const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
export const PREFERS_DARK = "(prefers-color-scheme: dark)";

/** A media query's live value. `serverValue` is used on the server and during hydration. */
export function useMediaQuery(query: string, serverValue = false): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [query],
  );
  const get = useCallback(() => window.matchMedia(query).matches, [query]);
  return useSyncExternalStore(subscribe, get, () => serverValue);
}

/** True when the visitor asks for reduced motion. False on the server. */
export const useReducedMotion = (): boolean => useMediaQuery(REDUCED_MOTION);

/** The scheme to draw in: the prop if forced, else the system's. "light" on the server. */
export function useColorScheme(theme: Theme): Scheme {
  const dark = useMediaQuery(PREFERS_DARK);
  return theme === "auto" ? (dark ? "dark" : "light") : theme;
}

/** For event handlers and effects: the current reduced-motion setting. */
export const prefersReducedMotion = (): boolean =>
  typeof window !== "undefined" && window.matchMedia(REDUCED_MOTION).matches;

/** Only Chromium bends a backdrop with an svg filter. The others say they can, and then show no glass at all. */
export const canBend = (): boolean => "userAgentData" in navigator;
