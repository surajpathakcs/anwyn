import { useCallback, useSyncExternalStore } from "react";

/** "auto" follows the site's own switch, or without one the visitor's system setting. */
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

/** What the site itself has chosen on its <html>, in either of the usual ways. The same rule as in theme.css. */
function siteScheme(): Scheme | null {
  const { classList, dataset } = document.documentElement;
  if (classList.contains("dark") || dataset.theme === "dark") return "dark";
  if (classList.contains("light") || dataset.theme === "light") return "light";
  return null;
}
function watchSite(onChange: () => void): () => void {
  const watch = new MutationObserver(onChange);
  watch.observe(document.documentElement, { attributeFilter: ["class", "data-theme"] });
  return () => watch.disconnect();
}

/** The scheme to draw in: the prop if forced, else the site's, else the system's. "light" on the server. */
export function useColorScheme(theme: Theme): Scheme {
  const dark = useMediaQuery(PREFERS_DARK);
  const site = useSyncExternalStore(watchSite, siteScheme, () => null);
  return theme === "auto" ? (site ?? (dark ? "dark" : "light")) : theme;
}

/** For event handlers and effects: the current reduced-motion setting. */
export const prefersReducedMotion = (): boolean =>
  typeof window !== "undefined" && window.matchMedia(REDUCED_MOTION).matches;

/** Only Chromium bends a backdrop with an svg filter. The others say they can, and then show no glass at all. */
export const canBend = (): boolean => "userAgentData" in navigator;
